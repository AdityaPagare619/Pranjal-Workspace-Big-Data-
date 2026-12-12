"""Layer 3: the measurements that turn constraints into rules (docs/constraints.md, configs/quality_rules.yaml).

Everything reads the staged views. The few source-level audits that need text columns read them remotely at the pinned
commit, projected to the columns needed and cut at the same cutoff. Facts first measured in the Colab probes of 2026-12-11
are re-derived here and asserted against configs/expectations.yaml (EXP-*), so the probe numbers become run evidence.
"""
from .integrity import stacked
from .store import TABLES, types

PRE_ACCOUNT = [('posts', 'OwnerUserId', 'CreationDate'), ('comments', 'UserId', 'CreationDate'),
               ('postHistory', 'UserId', 'CreationDate'), ('votes', 'UserId', 'CreationDate'), ('badges', 'UserId', 'Date')]

Q_PRE_ACCOUNT = """SELECT '{t}' AS source, CAST(year(e."{tc}") AS INTEGER) AS event_year, count(*) AS events,
       count(DISTINCT e."{fk}") AS users,
       round(avg(EPOCH(u.CreationDate - e."{tc}") / 86400.0), 1) AS mean_gap_days,
       round(median(EPOCH(u.CreationDate - e."{tc}") / 86400.0), 1) AS median_gap_days,
       round(max(EPOCH(u.CreationDate - e."{tc}") / 86400.0), 1) AS max_gap_days
FROM {t} e JOIN users u ON u.Id = e."{fk}"
WHERE e."{tc}" < u.CreationDate GROUP BY 1, 2"""
DOC_PRE_ACCOUNT = {'source': 'event table', 'event_year': 'calendar year of the event', 'events': 'events dated before their author\'s account',
                   'users': 'distinct authors of those events', 'mean_gap_days': 'mean days from the event to the account creation',
                   'median_gap_days': 'median of the same gap', 'max_gap_days': 'largest gap'}

Q_COMMUNITY = """SELECT PostTypeId, CAST(year(CreationDate) AS INTEGER) AS post_year, count(*) AS posts
FROM posts WHERE OwnerUserId = 0 GROUP BY 1, 2"""
DOC_COMMUNITY = {'PostTypeId': 'post type of the Community account\'s posts', 'post_year': 'calendar year', 'posts': 'posts'}

Q_COMMUNITY_SEEDS = """SELECT CAST(t."timestamp" AS DATE) AS seed, t.contribution AS label,
       (SELECT count(*) FROM posts p WHERE p.OwnerUserId = 0 AND p.CreationDate > t."timestamp"
          AND p.CreationDate <= t."timestamp" + INTERVAL 91 DAY) AS community_posts_in_window
FROM task_train t WHERE t.OwnerUserId = 0"""
DOC_COMMUNITY_SEEDS = {'seed': 'train seed at which the Community account is in the population', 'label': 'its label at that seed',
                       'community_posts_in_window': 'its own posts inside the 91-day label window (why the label is almost always 1)'}

Q_HEAVY = """WITH c AS (
    SELECT "{u}" AS uid, count(*) AS n, count(DISTINCT CAST("{t}" AS DATE)) AS active_days, min("{t}") AS first_event, max("{t}") AS last_event
    FROM {tab} GROUP BY 1),
d AS (SELECT uid, max(k) AS max_per_day FROM (SELECT "{u}" AS uid, CAST("{t}" AS DATE) AS dd, count(*) AS k FROM {tab} GROUP BY 1, 2) GROUP BY 1)
SELECT '{tab}' AS source, c.uid AS user_id, (c.uid IS NULL) AS is_null_group, c.n AS events,
       round(100.0 * c.n / (SELECT count(*) FROM {tab}), 2) AS share_pct, c.active_days, d.max_per_day,
       round(c.n * 1.0 / c.active_days, 1) AS events_per_active_day, CAST(c.first_event AS TIMESTAMP) AS first_event, CAST(c.last_event AS TIMESTAMP) AS last_event
FROM c JOIN d ON d.uid IS NOT DISTINCT FROM c.uid ORDER BY c.n DESC LIMIT 12"""
DOC_HEAVY = {'source': 'table', 'user_id': 'user id (NULL = the group of rows with no user: deleted accounts, not one user)',
             'is_null_group': 'true for the NULL group', 'events': 'rows of this user in the table', 'share_pct': 'share of the table',
             'active_days': 'distinct calendar days with a row', 'max_per_day': 'most rows on a single day', 'events_per_active_day': 'mean rows per active day',
             'first_event': 'first row time', 'last_event': 'last row time'}

Q_DUPLICATES = """SELECT 'badges' AS table_name, 'all' AS subset, count(*) AS rows, count(*) FILTER (WHERE n > 1) AS rows_sharing,
       round(100.0 * count(*) FILTER (WHERE n > 1) / count(*), 2) AS pct_sharing
FROM (SELECT count(*) OVER (PARTITION BY UserId, Date) AS n FROM badges)
UNION ALL
SELECT 'postHistory', CASE WHEN PostHistoryTypeId IN (1, 2, 3) THEN 'initial revision (1-3)' WHEN PostHistoryTypeId IN (4, 5, 6) THEN 'edit (4-6)' ELSE 'other types' END,
       count(*), count(*) FILTER (WHERE n > 1), round(100.0 * count(*) FILTER (WHERE n > 1) / count(*), 2)
FROM (SELECT PostHistoryTypeId, count(*) OVER (PARTITION BY PostId, UserId, CreationDate) AS n FROM postHistory) GROUP BY 2
UNION ALL
SELECT 'postHistory', 'all', count(*), count(*) FILTER (WHERE n > 1), round(100.0 * count(*) FILTER (WHERE n > 1) / count(*), 2)
FROM (SELECT count(*) OVER (PARTITION BY PostId, UserId, CreationDate) AS n FROM postHistory)
UNION ALL
SELECT 'comments', 'same user, post and time', count(*), count(*) FILTER (WHERE n > 1), round(100.0 * count(*) FILTER (WHERE n > 1) / count(*), 2)
FROM (SELECT count(*) OVER (PARTITION BY UserId, PostId, CreationDate) AS n FROM comments)"""
DOC_DUPLICATES = {'table_name': 'table', 'subset': 'which rows', 'rows': 'rows in the subset',
                  'rows_sharing': 'rows that share the grouping key with at least one other row', 'pct_sharing': 'rows_sharing as a percentage of rows'}

Q_NULL_OWNER = """SELECT 'posts' AS source, CAST(year(CreationDate) AS INTEGER) AS event_year, count(*) AS rows,
       count(*) FILTER (WHERE OwnerUserId IS NULL) AS null_user, round(100.0 * count(*) FILTER (WHERE OwnerUserId IS NULL) / count(*), 2) AS pct_null_user
FROM posts GROUP BY 2
UNION ALL SELECT 'comments', CAST(year(CreationDate) AS INTEGER), count(*), count(*) FILTER (WHERE UserId IS NULL),
       round(100.0 * count(*) FILTER (WHERE UserId IS NULL) / count(*), 2) FROM comments GROUP BY 2
UNION ALL SELECT 'postHistory', CAST(year(CreationDate) AS INTEGER), count(*), count(*) FILTER (WHERE UserId IS NULL),
       round(100.0 * count(*) FILTER (WHERE UserId IS NULL) / count(*), 2) FROM postHistory GROUP BY 2"""
DOC_NULL_OWNER = {'source': 'table', 'event_year': 'calendar year', 'rows': 'rows that year', 'null_user': 'rows with no user',
                  'pct_null_user': 'null_user as a percentage of rows'}

Q_POPULATION = """WITH ev AS (SELECT OwnerUserId AS u FROM posts WHERE OwnerUserId IS NOT NULL
                  UNION SELECT UserId FROM comments WHERE UserId IS NOT NULL
                  UNION SELECT UserId FROM votes WHERE UserId IS NOT NULL)
SELECT (SELECT count(*) FROM ev) AS union_users, (SELECT count(*) FROM task_test_keys) AS test_keys,
       (SELECT count(*) FROM ev WHERE u IN (SELECT OwnerUserId FROM task_test_keys)) AS matched,
       (SELECT count(*) FROM ev WHERE u NOT IN (SELECT Id FROM users)) AS union_users_not_in_users,
       (SELECT count(DISTINCT OwnerUserId) FROM posts p WHERE OwnerUserId IS NOT NULL
          AND NOT EXISTS (SELECT 1 FROM users x WHERE x.Id = p.OwnerUserId)) AS orphan_post_owners"""
DOC_POPULATION = {'union_users': 'distinct users with a post, comment or voter-attributed vote in the staged data',
                  'test_keys': 'users in the staged test keys', 'matched': 'union users that are test keys',
                  'union_users_not_in_users': 'union users with no row in staged users (account created after the cutoff)',
                  'orphan_post_owners': 'distinct owners of posts whose user row is not staged'}

Q_PROFILE = """SELECT '{t}' AS table_name, '{c}' AS column_name, count(*) AS rows, count(*) - count("{c}") AS nulls,
       count(DISTINCT "{c}") AS distinct_values, CAST(min("{c}") AS VARCHAR) AS min_value, CAST(max("{c}") AS VARCHAR) AS max_value FROM {t}"""
DOC_PROFILE = {'table_name': 'staged table', 'column_name': 'staged column', 'rows': 'rows', 'nulls': 'NULL values',
               'distinct_values': 'distinct non-NULL values', 'min_value': 'minimum (as text)', 'max_value': 'maximum (as text)'}

SOURCE = {   # remote source-level audits: (relation, query, doc). {u}/{p}/{c}/{h} are filled with hf:// paths
    'account_id_nulls.csv': ("""SELECT Id, CAST(CreationDate AS TIMESTAMP) AS created, DisplayName AS display_name FROM read_parquet('{users}')
WHERE AccountId IS NULL AND CreationDate <= TIMESTAMP '{cutoff}' ORDER BY Id""",
                             {'Id': 'user id', 'created': 'account creation time', 'display_name': 'public display name'}),
    'display_name_fallbacks.csv': ("""SELECT 'comments' AS source, count(*) FILTER (WHERE UserId IS NULL AND UserDisplayName IS NOT NULL) AS null_user_with_name,
       count(*) FILTER (WHERE UserId IS NULL AND UserDisplayName IS NULL) AS null_user_no_name,
       count(*) FILTER (WHERE UserId IS NOT NULL AND UserDisplayName IS NOT NULL) AS user_and_name
FROM read_parquet('{comments}') WHERE CreationDate <= TIMESTAMP '{cutoff}'
UNION ALL SELECT 'posts', count(*) FILTER (WHERE OwnerUserId IS NULL AND OwnerDisplayName IS NOT NULL), count(*) FILTER (WHERE OwnerUserId IS NULL AND OwnerDisplayName IS NULL),
       count(*) FILTER (WHERE OwnerUserId IS NOT NULL AND OwnerDisplayName IS NOT NULL) FROM read_parquet('{posts}') WHERE CreationDate <= TIMESTAMP '{cutoff}'
UNION ALL SELECT 'postHistory', count(*) FILTER (WHERE UserId IS NULL AND UserDisplayName IS NOT NULL), count(*) FILTER (WHERE UserId IS NULL AND UserDisplayName IS NULL),
       count(*) FILTER (WHERE UserId IS NOT NULL AND UserDisplayName IS NOT NULL) FROM read_parquet('{history}') WHERE CreationDate <= TIMESTAMP '{cutoff}'""",
                                 {'source': 'table', 'null_user_with_name': 'rows with no user id but a display name (the name is the fallback)',
                                  'null_user_no_name': 'rows with neither (system events or fully anonymous)', 'user_and_name': 'rows with both a user id and a name'}),
    'title_tags_by_type.csv': ("""SELECT PostTypeId, count(*) AS posts, count(*) FILTER (WHERE Title IS NULL) AS title_null, count(*) FILTER (WHERE Tags IS NULL) AS tags_null
FROM read_parquet('{posts}') WHERE CreationDate <= TIMESTAMP '{cutoff}' GROUP BY 1""",
                               {'PostTypeId': 'post type', 'posts': 'posts', 'title_null': 'posts without a title', 'tags_null': 'posts without tags'}),
}


def run(con, run, exp, remote=None, cutoff='2021-01-01'):
    out = {}

    def eq(check_id, description, expected, observed, kind='HARD'):
        return run.check(check_id, kind, description, expected, observed, expected == observed)

    with run.stage('quality: measurements'):
        q = stacked([Q_PRE_ACCOUNT.format(t=t, fk=fk, tc=tc) for t, fk, tc in PRE_ACCOUNT])
        out['pre'] = run.table(con, 'pre_account_events.csv', q, {**DOC_PRE_ACCOUNT}, 'source, event_year')
        posts = {r['event_year']: r['events'] for r in out['pre'] if r['source'] == 'posts'}
        eq('EXP-q1', 'posts dated before their owner\'s account, by year, equal the Colab probe of 2026-12-11', exp['probe_pre_account_posts'], posts, 'CLAIM')
        eq('EXP-q1b', 'the same posts in total equal the staged child-before-parent count of run 1.3a', 2271, sum(posts.values()))

        out['community'] = run.table(con, 'community_posts.csv', Q_COMMUNITY, DOC_COMMUNITY, 'PostTypeId, post_year')
        by_type = {}
        for r in out['community']:
            by_type[r['PostTypeId']] = by_type.get(r['PostTypeId'], 0) + r['posts']
        eq('EXP-q2', 'Community account posts by type equal the probe (mostly tag wikis, type 5)', exp['probe_community_posts_by_type'], by_type, 'CLAIM')
        out['community_seeds'] = run.table(con, 'community_seeds.csv', Q_COMMUNITY_SEEDS, DOC_COMMUNITY_SEEDS, 'seed')

        parts = [Q_HEAVY.format(tab=tab, u=u, t=t) for tab, u, t in (('comments', 'UserId', 'CreationDate'), ('postHistory', 'UserId', 'CreationDate'), ('posts', 'OwnerUserId', 'CreationDate'))]
        out['heavy'] = run.table(con, 'heavy_users.csv', stacked(parts), DOC_HEAVY, 'source, events DESC')

        out['dups'] = run.table(con, 'natural_duplicates.csv', Q_DUPLICATES, DOC_DUPLICATES, 'table_name, subset')
        get = lambda t, s: next(r for r in out['dups'] if r['table_name'] == t and r['subset'] == s)['rows_sharing']
        eq('EXP-q4', 'rows sharing (user, time) in badges and (post, user, time) in postHistory equal the probe',
           exp['probe_rows_sharing_timestamp'], {'badges': get('badges', 'all'), 'postHistory': get('postHistory', 'all')}, 'CLAIM')

        out['null_owner'] = run.table(con, 'null_owner_by_year.csv', Q_NULL_OWNER, DOC_NULL_OWNER, 'source, event_year')
        pct = {r['event_year']: float(r['pct_null_user']) for r in out['null_owner'] if r['source'] == 'posts'}
        eq('EXP-q6', 'share of posts with no owner by year equals the probe (it falls, then stays near 1-1.6%)', exp['probe_null_owner_pct_posts'], pct, 'CLAIM')

        pop = run.table(con, 'population_check.csv', Q_POPULATION, DOC_POPULATION)[0]
        out['population'] = pop
        eq('EXP-q5', 'union of event users and the test keys equal the probe', exp['probe_population'],
           {'union_users': pop['union_users'], 'test_keys': pop['test_keys'], 'matched': pop['matched']}, 'CLAIM')
        eq('Q-POP', 'users with events but no staged account are exactly the distinct owners of orphan posts, and explain the gap to the test keys',
           (27, 27, 27), (pop['union_users'] - pop['matched'], pop['union_users_not_in_users'], pop['orphan_post_owners']), 'CLAIM')

    with run.stage('quality: column profile'):
        records = []
        for t in TABLES:
            for c, _ in types(con, f'SELECT * FROM {t}'):
                records.append(con.execute(Q_PROFILE.format(t=t, c=c)).fetchall()[0])
        keys = list(DOC_PROFILE)
        run.write_rows('column_profile.csv', [dict(zip(keys, r)) for r in records], DOC_PROFILE)
        eq('PRF-01', 'every staged column was profiled (33 columns)', 33, len(records))

    if remote:
        with run.stage('quality: source audits (remote, projected)'):
            paths = dict(remote, cutoff=cutoff)
            for name, (query, doc) in SOURCE.items():
                try:
                    out[name] = run.table(con, name, query.format(**paths), doc)
                except Exception as exc:              # an audit that cannot run is a finding, not a reason to lose the run
                    run.check(f'AUD/{name}', 'CLAIM', 'the remote source audit ran', 'rows', f'{type(exc).__name__}: {str(exc)[:160]}', False)
            if 'account_id_nulls.csv' in out:
                eq('EXP-q6b', 'staged users with a NULL AccountId equal the footer count of run 1.1b (16, minus any created after the cutoff)',
                   True, 0 < len(out['account_id_nulls.csv']) <= 16, 'CLAIM')
    return out
