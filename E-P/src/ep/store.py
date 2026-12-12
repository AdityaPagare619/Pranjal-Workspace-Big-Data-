"""The staged snapshot as a versioned, immutable store: publish to Drive, verify, load.

Identity of a staged file is its CONTENT (row count, column types, md5 over every row), not its bytes:
the same rows can be encoded into different parquet bytes, so a file hash proves "the copy is intact" but
cannot prove "this is the same data". Both are checked, for different questions.
"""
import json
import os
import shutil

from .audit import sha256, utc_now

TABLES = ['users', 'posts', 'comments', 'votes', 'badges', 'postLinks', 'postHistory']
TASK_VIEWS = ['task_train', 'task_val', 'task_test_keys']
FILES = [f'{t}.parquet' for t in TABLES] + [f'{v}.parquet' for v in TASK_VIEWS]
TASK_ORDER = '"timestamp", OwnerUserId'
FEATURE_ORDER = '"uid", "seed"'      # features_* and predictions_* files are keyed by user and seed
PREDICTION_ORDER = '"entity_key", "prediction_cutoff", "model_id"'    # the shared output contract, CONTRACT section 12


def digest(con, query, cols, order, rowwise=False):
    """(rows, md5 of all rows in `order`). NULL is written as a marker, so (1, NULL) differs from (NULL, 1);
    control characters separate fields and rows, so a value cannot spill into its neighbour.
    rowwise=True hashes each row first and then the ordered row hashes (48 MB of text for 1.5M rows instead of one
    string of the whole table): used for wide feature and prediction files. It is a different function, so a
    rowwise digest is never comparable with a plain one. Staged files keep the plain form (their md5s are in git)."""
    row = " || chr(31) || ".join(f"coalesce(CAST(\"{c}\" AS VARCHAR), '∅')" for c in cols)
    if rowwise:
        return con.execute(f"SELECT count(*), md5(string_agg(md5({row}), '' ORDER BY {order})) FROM ({query})").fetchone()
    return con.execute(
        f"SELECT count(*), md5(string_agg({row}, chr(30) ORDER BY {order})) FROM ({query})").fetchone()


def types(con, query):
    return [(r[0], r[1]) for r in con.execute(f'DESCRIBE {query}').fetchall()]


def describe_file(con, path):
    """Everything that identifies one staged file: bytes, SHA-256, rows, column types, content digest."""
    name = os.path.basename(path)
    query = f"SELECT * FROM read_parquet('{path}')"
    column_types = types(con, query)
    cols = [c for c, _ in column_types]
    if name.startswith('task_'):
        order = TASK_ORDER
    elif name.startswith('features_'):
        order = FEATURE_ORDER
    elif name.startswith('predictions_'):
        order = PREDICTION_ORDER
    else:
        order = f'"{cols[0]}"'                                        # the primary key is the first column
    rows, md5 = digest(con, query, cols, order, rowwise=name.startswith(('features_', 'predictions_')))
    return {'bytes': os.path.getsize(path), 'sha256': sha256(path), 'rows': rows, 'md5': md5,
            'columns': [list(x) for x in column_types]}


def describe_dir(con, directory, names=None):
    names = names or FILES
    return {name: describe_file(con, os.path.join(directory, name))
            for name in names if os.path.exists(os.path.join(directory, name))}


def diff(expected, observed, with_bytes):
    """Differences between two describe_dir results. with_bytes=False compares content only."""
    keys = ['rows', 'md5', 'columns'] + (['bytes', 'sha256'] if with_bytes else [])
    problems = [f'{name}: missing' for name in expected if name not in observed]
    problems += [f'{name}: unexpected file' for name in observed if name not in expected]
    for name in expected:
        if name in observed:
            problems += [f'{name}: {k} differs' for k in keys if expected[name][k] != observed[name][k]]
    return problems


def _manifest(directory):
    with open(os.path.join(directory, 'MANIFEST.json'), encoding='utf-8') as handle:
        return json.load(handle)


def verify(con, directory):
    """Re-hash a published version against its own MANIFEST.json. Run at the start of every session."""
    files = _manifest(directory)['files']
    return diff(files, describe_dir(con, directory, list(files)), with_bytes=True)


def publish(con, stage_dir, drive_root, version, meta, area='staging', names=None):
    """Copy the verified local snapshot to Drive as an immutable version.

    1. describe the local files; 2. copy to <version>__tmp; 3. describe the copy and require it identical;
    4. write MANIFEST.json; 5. rename to <version>. An existing version is never overwritten: if it holds the
    same content it is kept and re-verified, otherwise the call raises and the version number must be bumped.
    """
    final = os.path.join(drive_root, area, version)
    tmp = final + '__tmp'
    os.makedirs(os.path.dirname(final), exist_ok=True)
    local = describe_dir(con, stage_dir, names)
    if os.path.exists(final):
        existing = _manifest(final)
        changed = diff(existing['files'], local, with_bytes=False)
        if changed:
            raise RuntimeError(f'{version} is already published with different content ({changed}). '
                               'Staged versions are immutable: publish this as a new version.')
        return {'status': 'already published, identical content', 'problems': verify(con, final),
                'manifest': existing}
    shutil.rmtree(tmp, ignore_errors=True)
    os.makedirs(tmp)
    for name in local:
        shutil.copy2(os.path.join(stage_dir, name), os.path.join(tmp, name))
    problems = diff(local, describe_dir(con, tmp, list(local)), with_bytes=True)
    if problems:
        shutil.rmtree(tmp, ignore_errors=True)
        raise RuntimeError('the Drive copy is not identical to the local snapshot: ' + '; '.join(problems))
    manifest = {'version': version, 'created_utc': utc_now(), **meta, 'files': local}
    with open(os.path.join(tmp, 'MANIFEST.json'), 'w', encoding='utf-8') as handle:
        json.dump(manifest, handle, indent=1, default=str)
    shutil.move(tmp, final)
    return {'status': 'published', 'problems': [], 'manifest': manifest}


def register_views(con, stage_dir, raw_dir=None):
    """Views the SQL files expect: <table> = staged, task_* = staged task files, raw_<table> = landed source."""
    for t in TABLES:
        con.execute(f"CREATE OR REPLACE VIEW {t} AS SELECT * FROM read_parquet('{stage_dir}/{t}.parquet')")
        if raw_dir:
            con.execute(f"CREATE OR REPLACE VIEW raw_{t} AS "
                        f"SELECT * FROM read_parquet('{raw_dir}/rel-stack/db/{t}.parquet')")
    for v in TASK_VIEWS:
        con.execute(f"CREATE OR REPLACE VIEW {v} AS SELECT * FROM read_parquet('{stage_dir}/{v}.parquet')")


def load(con, drive_root, version, local_dir='/content/stage', expected_md5=None):
    """Start of every later session: verify the Drive copy, copy it to local disk, register the views.

    expected_md5 ({file name without .parquet: content md5}, from configs/expectations.yaml) anchors the
    snapshot to a record kept in git, so a Drive folder that was edited together with its own MANIFEST.json
    still cannot pass as this version.
    """
    source = os.path.join(drive_root, 'staging', version)
    problems = verify(con, source)
    if problems:
        raise RuntimeError(f'staged snapshot {version} on Drive is damaged: {problems}')
    if expected_md5:
        files = _manifest(source)['files']
        wrong = [k for k, v in expected_md5.items() if files.get(f'{k}.parquet', {}).get('md5') != v]
        if wrong:
            raise RuntimeError(f'staged snapshot {version} differs from the digests recorded in git: {wrong}')
    shutil.rmtree(local_dir, ignore_errors=True)
    shutil.copytree(source, local_dir)
    register_views(con, local_dir)
    return _manifest(source)
