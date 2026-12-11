"""Write → audit → publish for one run, with stage timings and peak memory (cost is a result, O3)."""
import contextlib
import csv
import datetime as dt
import hashlib
import json
import os
import resource
import shutil
import time

CHECK_FIELDS = ['check_id', 'kind', 'description', 'expected', 'observed', 'status']


def sha256(path):
    digest = hashlib.sha256()
    with open(path, 'rb') as handle:
        for block in iter(lambda: handle.read(1 << 24), b''):
            digest.update(block)
    return digest.hexdigest()


def utc_now():
    return dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds')


class Run:
    """One notebook run. Outputs go to run_<id>__tmp; publish() renames the folder to run_<id>
    only if every HARD check passed, otherwise to run_<id>__FAILED."""

    def __init__(self, step, run_id, out_root, notebook, code_sha256):
        self.final = os.path.join(out_root, 'run_' + run_id.replace('.', '_'))
        self.tmp = self.final + '__tmp'
        shutil.rmtree(self.tmp, ignore_errors=True)
        os.makedirs(self.tmp)
        self.manifest = {'step': step, 'run_id': run_id, 'notebook': notebook, 'code_sha256': code_sha256,
                         'started_utc': utc_now(), 'stages': {}}
        self.checks, self.columns = [], []

    def check(self, check_id, kind, description, expected, observed, ok):
        if kind not in ('HARD', 'CLAIM'):
            raise ValueError(f'unknown check kind {kind!r}')
        status = 'PASS' if ok else ('FAIL' if kind == 'HARD' else 'MISMATCH')
        self.checks.append({'check_id': check_id, 'kind': kind, 'description': description,
                            'expected': str(expected), 'observed': str(observed), 'status': status})
        print(f'[{status:8}] {check_id:34} {description}')
        return ok

    @contextlib.contextmanager
    def stage(self, name):
        """Time a pipeline stage and record the process's peak memory so far (DuckDB runs in-process)."""
        start = time.perf_counter()
        try:
            yield
        finally:
            self.manifest['stages'][name] = {
                'seconds': round(time.perf_counter() - start, 1),
                'peak_rss_mb_so_far': round(resource.getrusage(resource.RUSAGE_SELF).ru_maxrss / 1024),
            }

    def write(self, con, name, query, doc):
        """Write a query result as CSV straight from DuckDB, so SQL decides every type (no pandas),
        and record each column's type and definition. Refuses columns without a definition."""
        described = con.execute(f'DESCRIBE SELECT * FROM (\n{query}\n)').fetchall()
        names = [row[0] for row in described]
        if set(names) != set(doc):
            raise ValueError(f'{name}: undefined columns {sorted(set(names) - set(doc))}, '
                             f'stale definitions {sorted(set(doc) - set(names))}')
        con.execute(f"COPY (\n{query}\n) TO '{os.path.join(self.tmp, name)}' (FORMAT CSV, HEADER)")
        self.columns += [{'file': name, 'column': n, 'type': t, 'definition': doc[n]} for n, t, *_ in described]

    def write_rows(self, name, records, doc):
        """Write Python-built rows (small tables made in the notebook) with the same column contract."""
        fields = list(doc)
        self._csv(name, records, fields)
        first = records[0] if records else {}
        self.columns += [{'file': name, 'column': f, 'type': type(first.get(f)).__name__, 'definition': doc[f]}
                         for f in fields]

    def _csv(self, name, records, fields):
        with open(os.path.join(self.tmp, name), 'w', newline='', encoding='utf-8') as handle:
            writer = csv.DictWriter(handle, fieldnames=fields, lineterminator='\n')
            writer.writeheader()
            writer.writerows(records)

    def publish(self, environment, inputs):
        """Audit, then publish. The manifest lists every output file with its size and SHA-256."""
        self._csv('checks.csv', self.checks, CHECK_FIELDS)
        self._csv('_columns.csv', self.columns, ['file', 'column', 'type', 'definition'])
        hard = [c for c in self.checks if c['kind'] == 'HARD']
        failed = [c for c in hard if c['status'] != 'PASS']
        outputs = {}
        for name in sorted(os.listdir(self.tmp)):
            path = os.path.join(self.tmp, name)
            outputs[name] = {'bytes': os.path.getsize(path), 'sha256': sha256(path)}
        self.manifest.update({
            'finished_utc': utc_now(), 'environment': environment, 'inputs': inputs,
            'hard_checks': len(hard), 'hard_failures': len(failed),
            'claim_checks': len(self.checks) - len(hard),
            'claim_mismatches': sum(c['status'] == 'MISMATCH' for c in self.checks),
            'outputs': outputs,
        })
        marker = '_FAILED.json' if failed else '_SUCCESS.json'
        with open(os.path.join(self.tmp, marker), 'w', encoding='utf-8') as handle:
            json.dump(self.manifest, handle, indent=2, default=str)
        final = self.final + '__FAILED' if failed else self.final
        shutil.rmtree(final, ignore_errors=True)
        os.replace(self.tmp, final)
        return final, shutil.make_archive(final, 'zip', final), failed
