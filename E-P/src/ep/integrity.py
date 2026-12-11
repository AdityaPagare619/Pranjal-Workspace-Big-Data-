"""Layer 2 integrity: what is true about keys, time, joins and codes.

Source-level facts are read from the landed files (raw_<table> views); everything downstream code will see
is read from the staged layer (<table> views). Each result is a CSV with typed columns and a written
definition for every column. A check is HARD when our own work depends on it, CLAIM when it tests a statement
from a document or from upstream code (a mismatch is a finding, not a failure).
"""
from . import columns, sql
from .store import TABLES, types

CODE_COLUMNS = [('posts', 'PostTypeId'), ('votes', 'VoteTypeId'), ('badges', 'Class'), ('badges', 'TagBased'),
                ('postLinks', 'LinkTypeId'), ('postHistory', 'PostHistoryTypeId')]
NULL_SCAN_DOC = {
    'table_name': 'source table',
    'column_name': 'staged column',
    'rows': 'rows in the source file',
    'nulls_scanned': 'NULLs counted by a full scan of the source column',
    'nulls_footer': 'NULLs reported by the parquet footer in run 1.1b',
}


def stacked(queries):
    return '\nUNION ALL\n'.join(f'SELECT * FROM (\n{q}\n)' for q in queries)


def foreign_keys(spec):
    return [(child, fk, parent) for child, m in spec['tables'].items() for fk, parent in m['fkeys'].items()]


def run(con, run, spec, cutoff, raw_dir, exp, footer_nulls):
    tables, out = spec['tables'], {}

    def eq(check_id, description, expected, observed, kind='HARD'):
        return run.check(check_id, kind, description, expected, observed, expected == observed)

    # 1 · keys and time, from the landed source files
    with run.stage('integrity: keys and time'):
        queries = [sql('integrity/keys.sql', table=t, path=f'{raw_dir}/rel-stack/db/{t}.parquet',
                       pkey=m['pkey'], time_col=m['time_col'], cutoff=cutoff) for t, m in tables.items()]
        out['keys'] = run.table(con, 'source_keys.csv', stacked(queries), columns('integrity/keys.sql'), 'table_name')
        for r in out['keys']:
            t = r['table_name']
            eq(f'EXP-rows/{t}', 'a full scan reproduces the footer row count of run 1.1b', exp['source_rows'][t], r['rows'])
            eq(f'KEY-01/{t}', 'primary key is non-null and unique', f"{r['rows']} distinct, 0 null",
               f"{r['distinct_ids']} distinct, {r['null_ids']} null")
            eq(f'TIM-01/{t}', 'no NULL in the time column', 0, r['null_times'])
            eq(f'EXP-after/{t}', 'rows dated after the cutoff equal the staging result (second, independent path)',
               exp['after_cutoff_rows'][t], r['rows_after_cutoff'])
            eq(f'KEY-02/{t}', 'primary key = 0-based row position (RelBench key contract)', 0,
               r['ids_off_row_position'], 'CLAIM')
            eq(f'KEY-03/{t}', 'rows in id order are in time order (ids were assigned after sorting by time)', 0,
               r['time_inversions_in_id_order'], 'CLAIM')
        for t, m in tables.items():
            lo, hi, n = con.execute(f'SELECT min("{m["pkey"]}"), max("{m["pkey"]}"), count(*) FROM {t}').fetchone()
            eq(f'KEY-04/{t}', 'staged ids are exactly 0..n-1 (the cutoff removed a suffix, not a middle)',
               (0, n - 1), (lo, hi), 'CLAIM')

    # 2 · do footer statistics tell the truth? A full scan of every staged column must reproduce them
    with run.stage('integrity: null scan'):
        records = []
        for t in tables:
            cols = [c for c, _ in types(con, f'SELECT * FROM {t}')]
            counts = con.execute('SELECT count(*), ' + ', '.join(f'count(*) - count("{c}")' for c in cols)
                                 + f' FROM raw_{t}').fetchone()
            differences = []
            for c, n in zip(cols, counts[1:]):
                records.append({'table_name': t, 'column_name': c, 'rows': counts[0],
                                'nulls_scanned': n, 'nulls_footer': footer_nulls[(t, c)]})
                if n != footer_nulls[(t, c)]:
                    differences.append(f'{c}: scan {n}, footer {footer_nulls[(t, c)]}')
            eq(f'NUL-01/{t}', 'a full scan reproduces the footer null count of every staged column',
               'no differences', '; '.join(differences) or 'no differences', 'CLAIM')
        run.write_rows('null_scan.csv', records, NULL_SCAN_DOC)

    # 3 · foreign keys, on the source and on the staged layer
    fks = foreign_keys(spec)
    with run.stage('integrity: foreign keys'):
        queries = []
        for layer, prefix in (('raw', 'raw_'), ('staged', '')):
            for child, fk, parent in fks:
                queries.append(sql('integrity/fk.sql', layer=layer, child=child, fk=fk, parent=parent,
                                   child_rel=prefix + child, parent_rel=prefix + parent,
                                   parent_pkey=tables[parent]['pkey'], child_time=tables[child]['time_col'],
                                   parent_time=tables[parent]['time_col']))
        out['fk'] = run.table(con, 'fk_integrity.csv', stacked(queries), columns('integrity/fk.sql'), 'layer, fk')
        for r in out['fk']:
            child, key = r['fk'].split('.')[0], f"{r['layer']}/{r['fk']}"
            want = exp['source_rows'][child] if r['layer'] == 'raw' else exp['staged_v1_rows'][child]
            eq(f'FK-02/{key}', 'the join neither multiplied nor lost child rows', want, r['child_rows'])
            eq(f'FK-03/{key}', 'null + orphan + matched = child rows', r['child_rows'],
               r['null_fk'] + r['orphans'] + r['matched'])
            if r['layer'] == 'raw':
                eq(f'FK-01/{key}', 'no orphans in the source: a NULL key means "parent absent"', 0, r['orphans'], 'CLAIM')
            else:
                eq(f'FK-04/{key}', 'orphans in the staged layer equal run 1.3a (children dated before the cutoff whose '
                   'parent is dated after it)', exp['staged_orphans'].get(r['fk'], 0), r['orphans'])

    # 4 · fan-out (staged): how many rows a join along each foreign key can create
    with run.stage('integrity: fan-out'):
        queries = [sql('integrity/fanout.sql', child=c, fk=fk, parent=p, child_rel=c, parent_rel=p,
                       parent_pkey=tables[p]['pkey']) for c, fk, p in fks]
        out['fanout'] = run.table(con, 'fanout.csv', stacked(queries), columns('integrity/fanout.sql'), 'fk')
        matched = {r['fk']: r['matched'] for r in out['fk'] if r['layer'] == 'staged'}
        for r in out['fanout']:
            eq(f"FAN-01/{r['fk']}", 'children counted per parent = children matched by the join (two queries)',
               matched[r['fk']], r['children'])

    # 5 · coded columns, vote types, post types, the system account (staged)
    with run.stage('integrity: codes'):
        queries = [sql('integrity/codes.sql', table=t, column=c, rel=t) for t, c in CODE_COLUMNS]
        out['codes'] = run.table(con, 'code_values.csv', stacked(queries), columns('integrity/codes.sql'),
                                 'table_name, column_name, value')
        out['votes_by_type'] = run.table(con, 'votes_by_type.csv', sql('integrity/votes_by_type.sql'),
                                         columns('integrity/votes_by_type.sql'))
        eq('EXP-voter', 'only vote type 8 (bounty start) carries a voter; type 5 is absent (run 1.3a)',
           exp['vote_types_with_voter'], sorted(r['VoteTypeId'] for r in out['votes_by_type'] if r['with_user'] > 0))
        eq('VOT-02', 'vote times are dates only: every vote is stamped at midnight', 0,
           sum(r['with_time_of_day'] for r in out['votes_by_type']), 'CLAIM')
        out['posts_by_type'] = run.table(con, 'posts_by_type.csv', sql('integrity/posts_by_type.sql'),
                                         columns('integrity/posts_by_type.sql'))
        eq('POS-01', 'only answers (PostTypeId 2) have a parent post', [2],
           sorted(r['PostTypeId'] for r in out['posts_by_type'] if r['with_parent'] > 0), 'CLAIM')
        out['special_users'] = run.table(con, 'special_users.csv', sql('integrity/special_users.sql'),
                                         columns('integrity/special_users.sql'))
        community = next((r for r in out['special_users'] if r['display_name'] == 'Community'), {})
        eq('EXP-community', 'the Community account (Id 0) is in the task population: rows per split as in run 1.3a',
           exp['community_task_rows'],
           {'train': community.get('train_rows'), 'val': community.get('val_rows'), 'test': community.get('test_rows')})
        eq('COM-02', 'no user has Id -1, so the task SQL filter u.id != -1 removes nobody', False,
           any(r['Id'] == -1 for r in out['special_users']), 'CLAIM')

    # 6 · rows per year: a third, independent path to the staged row counts, and the picture of the cutoff
    with run.stage('integrity: rows per year'):
        queries = [sql('integrity/rows_per_year.sql', table=t, rel=f'raw_{t}', time_col=m['time_col'], cutoff=cutoff)
                   for t, m in tables.items()]
        out['by_year'] = run.table(con, 'rows_per_year.csv', stacked(queries), columns('integrity/rows_per_year.sql'),
                                   'table_name, year')
        for t in tables:
            part = [r for r in out['by_year'] if r['table_name'] == t]
            eq(f'YR-01/{t}', 'rows per year add up to the source rows', exp['source_rows'][t],
               sum(r['rows'] for r in part))
            eq(f'YR-02/{t}', 'staged rows per year add up to the staged snapshot', exp['staged_v1_rows'][t],
               sum(r['staged_rows'] for r in part))
    return out
