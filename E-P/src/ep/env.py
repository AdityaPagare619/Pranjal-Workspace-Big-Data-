"""The Colab session: pinned engine, explicit settings, and a probe of the behaviours our code relies on."""
import os
import platform
import shutil
import sys

import duckdb

PINS = {'duckdb': '1.3.2', 'huggingface_hub': '1.33.0'}


def connect(work_dir, memory_limit='8GB'):
    """DuckDB session with every setting that can change results or resource use stated explicitly."""
    spill = os.path.join(work_dir, 'duckdb_spill')
    os.makedirs(spill, exist_ok=True)
    con = duckdb.connect()
    con.execute("SET TimeZone = 'UTC'")                  # naive timestamps never shift; now() is UTC on any machine
    con.execute(f"SET memory_limit = '{memory_limit}'")  # leaves RAM for Python on a ~12 GB runtime
    con.execute(f"SET temp_directory = '{spill}'")       # big joins spill to disk instead of failing
    con.execute('SET preserve_insertion_order = true')   # ORDER BY before a write is kept in the file
    return con


def _meminfo_gb(key):
    try:
        with open('/proc/meminfo') as handle:
            for line in handle:
                if line.startswith(key + ':'):
                    return round(int(line.split()[1]) / 1024 ** 2, 1)
    except OSError:
        pass
    return None


def _try(fn):
    try:
        return fn()
    except Exception as exc:  # a probe reports what it saw; it never stops the run
        return f'error: {type(exc).__name__}: {exc}'


def probe(con, work_dir):
    """Facts about this runtime, plus how values change type between DuckDB and pandas here."""
    import huggingface_hub
    import pandas as pd
    import pyarrow
    one = lambda query: con.execute(query).fetchone()[0]
    disk = shutil.disk_usage(work_dir)
    return {
        'python': sys.version.split()[0],
        'platform': platform.platform(),
        'duckdb': duckdb.__version__,
        'huggingface_hub': huggingface_hub.__version__,
        'pandas': pd.__version__,
        'pyarrow': pyarrow.__version__,
        'cpu_count': os.cpu_count(),
        'duckdb_threads': one("SELECT current_setting('threads')"),
        'duckdb_memory_limit': one("SELECT current_setting('memory_limit')"),
        'duckdb_timezone': one("SELECT current_setting('TimeZone')"),
        'ram_total_gb': _meminfo_gb('MemTotal'),
        'ram_available_gb': _meminfo_gb('MemAvailable'),
        'disk_free_gb': round(disk.free / 1024 ** 3, 1),
        # why counts are cast in SQL: an integer SUM is HUGEINT, which pandas can hold only as float
        'sum_of_integer_type': _try(lambda: one('SELECT typeof(sum(1::INTEGER))')),
        'sum_of_integer_in_pandas': _try(lambda: str(con.execute('SELECT sum(1::INTEGER) AS s').df()['s'].dtype)),
        # why staging casts times: what nanosecond arithmetic returns, and how pandas holds a TIMESTAMP
        'timestamp_ns_plus_interval_type': _try(lambda: one(
            "SELECT typeof(CAST('2020-10-01' AS TIMESTAMP_NS) + INTERVAL 91 DAY)")),
        'timestamp_in_pandas': _try(lambda: str(con.execute("SELECT TIMESTAMP '2020-10-01' AS t").df()['t'].dtype)),
    }
