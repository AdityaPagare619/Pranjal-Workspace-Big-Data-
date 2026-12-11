"""Staging v1: the structured columns of every table, rows up to the test cutoff, typed and sorted.

    staging_v1 = project(keys, FKs, time, codes) of select(time <= test_timestamp) of the source

This is RelBench's own `get_db(upto_test_timestamp=True)` without the text columns. No row dated after
the cutoff exists downstream of this layer, so no query on staged data can compute a test label.
Keys, FKs and time columns come from the pinned manifest; E-P chooses only the code columns below.
"""
import os

from .audit import sha256
from .source import remote

CODES = {  # columns kept besides keys, FKs and time: categorical codes only; text joins later, by need
    'users': ['AccountId'],
    'posts': ['PostTypeId'],
    'comments': [],
    'votes': ['VoteTypeId'],
    'badges': ['Class', 'TagBased', 'Name'],
    'postLinks': ['LinkTypeId'],
    'postHistory': ['PostHistoryTypeId'],
}
TASK_DIR = 'rel-stack/tasks/user-engagement'
PARQUET = '(FORMAT PARQUET, COMPRESSION ZSTD)'


def columns(spec, table):
    t = spec['tables'][table]
    return [t['pkey'], *t['fkeys'], t['time_col'], *CODES[table]]


def digest(con, query, cols, key):
    """(rows, md5 over the rows in key order). NULL is written as '∅', so (1, NULL) differs from (NULL, 1).

    It depends only on the values, not on how a parquet file encodes them, so it proves that a
    written file holds exactly the rows of the query that produced it.
    """
    row = " || '|' || ".join(f"coalesce(CAST(\"{c}\" AS VARCHAR), '∅')" for c in cols)
    return tuple(con.execute(
        f"SELECT count(*), md5(string_agg({row}, '¶' ORDER BY \"{key}\")) FROM (\n{query}\n)").fetchone())


def build(con, spec, raw, stage_dir, cutoff):
    """One parquet file per table. Times become TIMESTAMP (microseconds); the notebook proves first
    that no source time has a sub-microsecond part (TIM-01), so the cast loses nothing."""
    os.makedirs(stage_dir, exist_ok=True)
    facts = {}
    for table, t in spec['tables'].items():
        cols, time_col, key = columns(spec, table), t['time_col'], t['pkey']
        select = ', '.join(f'CAST("{c}" AS TIMESTAMP) AS "{c}"' if c == time_col else f'"{c}"' for c in cols)
        query = (f"SELECT {select} FROM read_parquet('{raw[f'rel-stack/db/{table}.parquet']}') "
                 f"WHERE \"{time_col}\" <= TIMESTAMP '{cutoff}' ORDER BY \"{key}\"")
        out = os.path.join(stage_dir, f'{table}.parquet')
        con.execute(f"COPY ({query}) TO '{out}' {PARQUET}")
        source_rows, source_md5 = digest(con, query, cols, key)
        staged_rows, staged_md5 = digest(con, f"SELECT * FROM read_parquet('{out}')", cols, key)
        facts[table] = {'table': table, 'columns': len(cols), 'source_rows': source_rows, 'staged_rows': staged_rows,
                        'source_md5': source_md5, 'staged_md5': staged_md5,
                        'bytes': os.path.getsize(out), 'sha256': sha256(out)}
    return facts


def build_task(con, cfg, raw, stage_dir):
    """Task files: train and val in full; test as its two key columns only, read remotely (rule D3)."""
    for split in ('train', 'val'):
        src = raw[f'{TASK_DIR}/{split}.parquet']
        con.execute(f"""COPY (SELECT CAST("timestamp" AS TIMESTAMP) AS "timestamp", OwnerUserId, contribution
                            FROM read_parquet('{src}') ORDER BY "timestamp", OwnerUserId)
                        TO '{os.path.join(stage_dir, f'task_{split}.parquet')}' {PARQUET}""")
    # the test file is never landed; DuckDB reads only these two column chunks at the pinned commit
    con.execute(f"""COPY (SELECT CAST("timestamp" AS TIMESTAMP) AS "timestamp", OwnerUserId
                        FROM read_parquet('{remote(cfg, f'{TASK_DIR}/test.parquet')}') ORDER BY "timestamp", OwnerUserId)
                    TO '{os.path.join(stage_dir, 'task_test_keys.parquet')}' {PARQUET}""")


def register(con, spec, raw, stage_dir):
    """Views: <table> = staged, raw_<table> = landed source, task_train / task_val / task_test_keys."""
    for table in spec['tables']:
        con.execute(f"CREATE OR REPLACE VIEW {table} AS SELECT * FROM read_parquet('{stage_dir}/{table}.parquet')")
        con.execute(f"CREATE OR REPLACE VIEW raw_{table} AS "
                    f"SELECT * FROM read_parquet('{raw[f'rel-stack/db/{table}.parquet']}')")
    for name in ('task_train', 'task_val', 'task_test_keys'):
        con.execute(f"CREATE OR REPLACE VIEW {name} AS SELECT * FROM read_parquet('{stage_dir}/{name}.parquet')")
