"""E-P pipeline: pinned source → raw landing → staging → integrity → labels. Runs on Colab.

The package (src/ep), the SQL it runs (sql/) and the pinned inputs (configs/) ship together as one
code bundle whose SHA-256 every run records, so each result traces to the exact code that made it.
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SQL_DIR = ROOT / 'sql'
CONFIG_DIR = ROOT / 'configs'


def sql(name, **params):
    """Text of sql/<name> with its {placeholders} filled.

    Params come from our config and the pinned manifest, never from data values, so plain
    substitution is safe here. A trailing semicolon is dropped so the query can be nested.
    """
    text = (SQL_DIR / name).read_text(encoding='utf-8').format(**params)
    return text.strip().rstrip(';')


def columns(name):
    """Column definitions from the '-- columns:' block at the top of sql/<name>.

    The SQL file is the contract of its output: the query and the meaning of every column it
    returns live in one place, and Run.write refuses to publish a table with an undefined column.
    """
    doc, inside = {}, False
    for line in (SQL_DIR / name).read_text(encoding='utf-8').splitlines():
        if line.strip() == '-- columns:':
            inside = True
        elif inside and line.startswith('--   '):
            key, _, text = line[5:].partition(':')
            doc[key.strip()] = text.strip()
        elif inside:
            break
    return doc


def rows(con, query):
    """Query result as a list of dicts. DuckDB integers arrive as Python int (never float)."""
    cursor = con.execute(query)
    names = [d[0] for d in cursor.description]
    return [dict(zip(names, values)) for values in cursor.fetchall()]


def collect(con, table, queries):
    """Run queries that return the same columns and stack their rows into one table."""
    con.execute(f'CREATE OR REPLACE TABLE {table} AS SELECT * FROM (\n{queries[0]}\n)')
    for query in queries[1:]:
        con.execute(f'INSERT INTO {table} SELECT * FROM (\n{query}\n)')
