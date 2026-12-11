"""Layer 2 labels: do we understand the target exactly?

The manifest's label SQL is executed VERBATIM on the staged layer, one seed at a time, and compared with the
shipped train and val files on the full key (timestamp, OwnerUserId). A negative control re-runs the same SQL
with a 730-day window: if it also "reproduced" the labels, the check could not tell the horizons apart.
Test labels are never computed: staged data ends at the test seed, so that window does not exist.
"""
import datetime as dt

from . import columns, rows, sql
from .integrity import stacked

CONTROL_DAYS = 730


def _dates(con, query):
    return [r['d'].isoformat() for r in rows(con, query)]


def regenerate(con, table, seeds, label_sql):
    """Run the manifest SQL for each seed (the SQL reads a table named `timestamps`) and collect the rows."""
    con.execute(f'CREATE OR REPLACE TABLE {table}("timestamp" TIMESTAMP, OwnerUserId BIGINT, contribution INTEGER)')
    for i, seed in enumerate(seeds, 1):
        con.execute(f"CREATE OR REPLACE TEMP TABLE timestamps AS SELECT TIMESTAMP '{seed}' AS \"timestamp\"")
        con.execute(f'INSERT INTO {table} SELECT "timestamp", OwnerUserId, CAST(contribution AS INTEGER) '
                    f'FROM (\n{label_sql}\n)')
        if i % 10 == 0 or i == len(seeds):
            print(f'  {table}: {i}/{len(seeds)} seeds', flush=True)


def run(con, run, spec, task_manifest, cutoff, val_seed, test_seed, exp):
    out = {}
    days = int(task_manifest['timedelta'].split()[0])
    run.check('LBL-00', 'HARD', 'the manifest horizon is the one this run tests', '91 days', task_manifest['timedelta'],
              task_manifest['timedelta'] == '91 days')

    def eq(check_id, description, expected, observed, kind='HARD'):
        return run.check(check_id, kind, description, expected, observed, expected == observed)

    def label_sql(window):                     # the contract text, with only the window filled in
        return task_manifest['sql'].replace('{timedelta}', f'{window} days').strip().rstrip(';')

    # 1 · seeds regenerated from RelBench's rule, compared with the shipped seeds
    min_ts = 'SELECT min(t) FROM (' + ' UNION ALL '.join(
        f'SELECT min("{m["time_col"]}") AS t FROM {name}' for name, m in spec['tables'].items()) + ')'
    seeds_sql = sql('task/seeds.sql', val_seed=val_seed, days=days, min_ts=min_ts)
    regenerated_seeds = _dates(con, f'SELECT DISTINCT CAST("timestamp" AS DATE) AS d FROM (\n{seeds_sql}\n) ORDER BY 1')
    shipped_seeds = _dates(con, 'SELECT d FROM (SELECT CAST("timestamp" AS DATE) AS d FROM task_train '
                                'UNION SELECT CAST("timestamp" AS DATE) FROM task_val) ORDER BY 1')
    eq('LBL-01', 'seeds regenerated from val_seed - k x 91 days equal the shipped seeds (RelBench rule)',
       shipped_seeds, regenerated_seeds, 'CLAIM')
    eq('LBL-01b', 'seed count: 46 train seeds and the val seed', 47, len(shipped_seeds))
    train_seeds = [s for s in shipped_seeds if s != val_seed]

    # 2 · the contract SQL at 91 days, then the negative control at 730 days on seeds whose window fits the data
    with run.stage('labels: manifest SQL at 91 days'):
        regenerate(con, 'regen_91', shipped_seeds, label_sql(days))
    cutoff_date = dt.date.fromisoformat(cutoff)
    fair = [s for s in train_seeds if dt.date.fromisoformat(s) + dt.timedelta(days=CONTROL_DAYS) <= cutoff_date]
    control = fair[10::10] + [fair[-1]]
    with run.stage('labels: negative control at 730 days'):
        regenerate(con, 'regen_730', control, label_sql(CONTROL_DAYS))

    shipped_all = '(SELECT "timestamp", OwnerUserId, contribution FROM task_train UNION ALL ' \
                  'SELECT "timestamp", OwnerUserId, contribution FROM task_val)'
    in_control = ', '.join(f"DATE '{s}'" for s in control)
    shipped_control = f'(SELECT * FROM {shipped_all} WHERE CAST("timestamp" AS DATE) IN ({in_control}))'
    queries = [sql('task/compare_labels.sql', horizon=days, shipped=shipped_all, regenerated='regen_91'),
               sql('task/compare_labels.sql', horizon=CONTROL_DAYS, shipped=shipped_control, regenerated='regen_730')]
    out['reproduction'] = run.table(con, 'label_reproduction.csv', stacked(queries),
                                    columns('task/compare_labels.sql'), 'horizon_days, seed')
    by = out['reproduction']
    for split, seeds in (('train', train_seeds), ('val', [val_seed])):
        part = [r for r in by if r['horizon_days'] == days and r['seed'].isoformat() in seeds]
        total = lambda key: sum(r[key] for r in part)
        eq(f'EXP-rows/{split}', 'the comparison covers every shipped row of the split', exp['task_rows'][split],
           total('shipped_rows'))
        eq(f'EXP-positives/{split}', 'shipped positives equal the published count (RelBench paper)',
           exp['task_positives'][split], total('shipped_positives'))
        eq(f'LBL-02/{split}', 'manifest SQL at 91 days reproduces the shipped rows and labels exactly '
           '(only shipped, only regenerated, label mismatches)', (0, 0, 0),
           (total('only_shipped'), total('only_regenerated'), total('label_mismatches')), 'CLAIM')
    control_rows = [r for r in by if r['horizon_days'] == CONTROL_DAYS]
    differences = sum(r['label_mismatches'] + r['only_shipped'] + r['only_regenerated'] for r in control_rows)
    run.check('LBL-04', 'CLAIM', f'negative control: the same SQL at {CONTROL_DAYS} days must NOT reproduce the labels '
              f'(seeds {", ".join(control)})', '> 0 differing rows', differences, differences > 0)

    # 3 · the test population from keys only: no label window is computed
    population = sql('task/population.sql', seed=test_seed)
    test = run.table(con, 'test_population.csv', sql('task/compare_test_population.sql', population=population),
                     columns('task/compare_test_population.sql'))[0]
    eq('EXP-rows/test', 'staged test keys equal the run 1.1b inventory', exp['task_rows']['test'], test['test_keys'])
    eq('LBL-05', 'the population rule at the test seed reproduces the staged test keys exactly',
       (exp['task_rows']['test'], 0, 0), (test['matched'], test['only_in_test_keys'], test['only_regenerated']), 'CLAIM')

    # 4 · task users against the staged users (relbench#402 and orphans)
    out['before_account'] = run.table(con, 'task_before_account.csv', sql('task/before_account.sql'),
                                      columns('task/before_account.sql'))
    for r in out['before_account']:
        eq(f"TSK-10/{r['split']}", 'every task user exists in the staged users', 0, r['orphan_rows'])
        eq(f"EXP-402/{r['split']}", 'rows whose user was created after the seed equal run 1.2a',
           exp['task_rows_before_account'][r['split']], r['rows_before_account'])
    return out
