"""Calibrate the instruments before measuring: every check must be able to fail.

Each test plants known defects in a tiny table and runs the production SQL on it. The result must equal exactly
what was planted. A check that cannot fail tells us nothing (lesson OD-4, run 1.2a).
Each test returns a list of (check_id, description, expected, observed); the notebook records them as HARD.
"""
import os

import duckdb

from . import rows, sql
from .store import digest


def _con():
    con = duckdb.connect()
    con.execute("SET TimeZone = 'UTC'")
    return con


def _keys(work_dir):
    # file rows (Id, time). Planted: a duplicate Id 2 at row 3, a NULL Id at row 4, one time inversion (Id 2 is
    # dated before Id 1), one nanosecond time, one midnight, two rows after the cutoff.
    path = os.path.join(work_dir, 'fixture_keys.parquet')
    _con().execute(f"""COPY (SELECT CAST(a AS BIGINT) AS Id, CAST(b AS TIMESTAMP_NS) AS ts FROM (VALUES
        (0, '2020-01-01 00:00:00'), (1, '2020-01-03 12:00:00'), (2, '2020-01-02 12:00:00'),
        (2, '2020-01-04 12:00:00'), (NULL, '2020-01-05 12:00:00.000000123')) AS v(a, b))
        TO '{path}' (FORMAT PARQUET)""")
    got = rows(_con(), sql('integrity/keys.sql', table='fixture', path=path, pkey='Id', time_col='ts',
                           cutoff='2020-01-04'))[0]
    fields = ['rows', 'null_ids', 'distinct_ids', 'ids_off_row_position', 'time_inversions_in_id_order',
              'sub_microsecond_times', 'midnight_times', 'rows_after_cutoff']
    return [('TST-01', 'keys.sql finds a planted duplicate, NULL key, inversion, ns time, midnight and late rows',
             [5, 1, 3, 2, 1, 1, 1, 2], [got[f] for f in fields])]


def _fk():
    # parents 0, 1, 2 dated 2020-01-02. Children: one match, one match dated a day before its parent,
    # one NULL reference, one reference to a parent that does not exist.
    con = _con()
    con.execute("""CREATE TABLE fx_parent AS SELECT CAST(a AS BIGINT) AS Id, CAST(b AS TIMESTAMP) AS t
                   FROM (VALUES (0, '2020-01-02'), (1, '2020-01-02'), (2, '2020-01-02')) AS v(a, b)""")
    con.execute("""CREATE TABLE fx_child AS SELECT CAST(a AS BIGINT) AS ref, CAST(b AS TIMESTAMP) AS t
                   FROM (VALUES (0, '2020-01-03'), (1, '2020-01-01'), (NULL, '2020-01-03'), (9, '2020-01-03')) AS v(a, b)""")
    got = rows(con, sql('integrity/fk.sql', layer='fixture', child='fx_child', fk='ref', parent='fx_parent',
                        child_rel='fx_child', parent_rel='fx_parent', parent_pkey='Id', child_time='t',
                        parent_time='t'))[0]
    fields = ['child_rows', 'null_fk', 'orphans', 'matched', 'child_before_parent',
              'parents_with_earlier_children', 'max_days_child_before_parent']
    return [('TST-02', 'fk.sql finds a planted NULL reference, orphan and child dated before its parent',
             [4, 1, 1, 2, 1, 1, 1], [got[f] for f in fields])]


def _fanout():
    # parents 0..3 with 1, 3, 5 and 0 children, plus one child with a NULL reference
    con = _con()
    con.execute('CREATE TABLE fx_parent AS SELECT CAST(range AS BIGINT) AS Id FROM range(4)')
    con.execute("""CREATE TABLE fx_child AS
                   SELECT CAST(0 AS BIGINT) AS ref FROM range(1) UNION ALL SELECT 1 FROM range(3)
                   UNION ALL SELECT 2 FROM range(5) UNION ALL SELECT NULL""")
    got = rows(con, sql('integrity/fanout.sql', child='fx_child', fk='ref', parent='fx_parent',
                        child_rel='fx_child', parent_rel='fx_parent', parent_pkey='Id'))[0]
    fields = ['parents', 'parents_with_children', 'children', 'p50', 'max_children']
    return [('TST-03', 'fanout.sql counts children per parent and ignores NULL references',
             [4, 3, 9, 3, 5], [got[f] for f in fields])]


def _label_tables(con):
    # seed 2020-01-01; 91 days later is 2020-04-01 00:00:00 (2020 is a leap year)
    con.execute("""CREATE TABLE users AS SELECT CAST(a AS BIGINT) AS Id, TIMESTAMP '2019-01-01' AS CreationDate
                   FROM (VALUES (-1), (0), (1), (2), (3), (4)) AS v(a)""")
    con.execute("""CREATE TABLE posts AS SELECT CAST(a AS BIGINT) AS Id, CAST(b AS BIGINT) AS OwnerUserId,
                   CAST(c AS TIMESTAMP) AS CreationDate FROM (VALUES
                   (10, 0, '2020-01-01 00:00:00'),      -- user 0: exactly at the seed, nothing later
                   (11, -1, '2019-06-01 00:00:00'),     -- user -1: excluded by the manifest filter
                   (12, 4, '2020-02-01 00:00:00')       -- user 4: only after the seed, not in the population
                   ) AS v(a, b, c)""")
    con.execute("""CREATE TABLE comments AS SELECT CAST(a AS BIGINT) AS Id, CAST(b AS BIGINT) AS UserId,
                   CAST(c AS TIMESTAMP) AS CreationDate FROM (VALUES
                   (20, 1, '2019-06-01 00:00:00'), (21, 1, '2020-04-01 00:00:00'),           -- user 1: at the window end
                   (22, 2, '2019-06-01 00:00:00'), (23, 2, '2020-04-01 00:00:00.000001')     -- user 2: 1 microsecond late
                   ) AS v(a, b, c)""")
    con.execute("""CREATE TABLE votes AS SELECT CAST(a AS BIGINT) AS Id, CAST(b AS BIGINT) AS UserId,
                   CAST(c AS TIMESTAMP) AS CreationDate FROM (VALUES
                   (30, 3, '2019-06-01 00:00:00'),      -- user 3: in the population through a vote
                   (31, NULL, '2020-02-01 00:00:00')    -- anonymous vote in the window: counts for nobody
                   ) AS v(a, b, c)""")
    con.execute("CREATE TABLE timestamps AS SELECT TIMESTAMP '2020-01-01' AS \"timestamp\"")


def _labels(label_sql):
    con = _con()
    _label_tables(con)
    query = label_sql.strip().rstrip(';')
    got = rows(con, f'SELECT OwnerUserId, contribution FROM (\n{query}\n) ORDER BY OwnerUserId')
    return [('TST-04', 'manifest SQL: population uses <= seed, window is (seed, seed + 91 d], '
                       'Id -1 and NULL voters are excluded',
             [(0, 0), (1, 1), (2, 0), (3, 0)], [(r['OwnerUserId'], r['contribution']) for r in got])]


def _population():
    con = _con()
    _label_tables(con)
    got = rows(con, f"SELECT OwnerUserId FROM (\n{sql('task/population.sql', seed='2020-01-01')}\n) ORDER BY 1")
    return [('TST-05', 'population.sql selects the same users as the manifest SQL',
             [0, 1, 2, 3], [r['OwnerUserId'] for r in got])]


def _seeds():
    con = _con()
    got = rows(con, sql('task/seeds.sql', val_seed='2020-10-01', days=91,
                        min_ts="SELECT TIMESTAMP '2020-01-15'") + ' ORDER BY 1')
    return [('TST-06', 'seeds.sql steps back 91 days from val and stops at the earliest timestamp',
             ['2020-04-02', '2020-07-02', '2020-10-01'], [r['timestamp'].date().isoformat() for r in got])]


def _compare():
    # seed S: shipped users 1 (1), 2 (0), 3 (1); regenerated users 1 (1), 2 (1), 4 (0).
    # User 2 differs in label, user 3 is only shipped, user 4 is only regenerated.
    con = _con()
    con.execute("""CREATE TABLE fx_ship AS SELECT TIMESTAMP '2020-01-01' AS "timestamp", CAST(a AS BIGINT) AS OwnerUserId,
                   CAST(b AS INTEGER) AS contribution FROM (VALUES (1, 1), (2, 0), (3, 1)) AS v(a, b)""")
    con.execute("""CREATE TABLE fx_regen AS SELECT TIMESTAMP '2020-01-01' AS "timestamp", CAST(a AS BIGINT) AS OwnerUserId,
                   CAST(b AS INTEGER) AS contribution FROM (VALUES (1, 1), (2, 1), (4, 0)) AS v(a, b)""")
    got = rows(con, sql('task/compare_labels.sql', horizon=91, shipped='fx_ship', regenerated='fx_regen'))[0]
    fields = ['shipped_rows', 'regenerated_rows', 'matched_rows', 'only_shipped', 'only_regenerated',
              'label_mismatches', 'shipped_positives', 'regenerated_positives']
    return [('TST-07', 'compare_labels.sql finds a planted flipped label, a missing key and an extra key',
             [3, 3, 2, 1, 1, 1, 2, 2], [got[f] for f in fields])]


def _digest():
    con = _con()
    d = lambda q: digest(con, q, ['id', 'x'], '"id"')
    base = "SELECT * FROM (VALUES (1,'a'),(2,CAST(NULL AS VARCHAR)),(3,'c')) v(id,x)"
    changed = "SELECT * FROM (VALUES (1,'a'),(2,CAST(NULL AS VARCHAR)),(3,'x')) v(id,x)"
    dropped = "SELECT * FROM (VALUES (1,'a'),(2,CAST(NULL AS VARCHAR))) v(id,x)"
    filled = "SELECT * FROM (VALUES (1,'a'),(2,'2'),(3,'c')) v(id,x)"
    return [('TST-08', 'digest repeats on identical rows', True, d(base) == d(base)),
            ('TST-09', 'digest sees a changed value', True, d(base) != d(changed)),
            ('TST-10', 'digest sees a missing row', True, d(base) != d(dropped)),
            ('TST-11', 'digest sees a NULL replaced by a value', True, d(base) != d(filled))]


def _features():
    """The feature pipeline on a hand-built world. Seed S = 2020-01-01. User 1 exists since 2019-01-01; user 2's account is
    created after S, although the posts and comments attributed to user 2 are dated before S (the #402 pattern)."""
    from . import features
    con = _con()
    con.execute("CREATE TABLE users AS SELECT CAST(a AS BIGINT) AS Id, CAST(b AS TIMESTAMP) AS CreationDate FROM (VALUES "
                "(1, '2019-01-01'), (2, '2020-06-01')) AS v(a, b)")
    con.execute("""CREATE TABLE posts AS SELECT CAST(a AS BIGINT) AS Id, CAST(b AS BIGINT) AS OwnerUserId, CAST(NULL AS BIGINT) AS ParentId,
                   CAST(c AS TIMESTAMP) AS CreationDate, CAST(d AS BIGINT) AS PostTypeId FROM (VALUES
                   (10, 1, '2019-12-25 12:00:00', 1),      -- question by user 1, inside every window
                   (11, 1, '2020-01-01 00:00:00', 1),      -- exactly at the seed: must be excluded
                   (12, 2, '2019-12-20 00:00:00', 1)       -- by user 2 before user 2's account exists: known only from 2020-06-01
                   ) AS v(a, b, c, d)""")
    con.execute("""CREATE TABLE comments AS SELECT CAST(a AS BIGINT) AS Id, CAST(b AS BIGINT) AS PostId, CAST(c AS BIGINT) AS UserId,
                   CAST(d AS TIMESTAMP) AS CreationDate FROM (VALUES
                   (20, 10, 1, '2019-12-31 00:00:00'),     -- own comment, the last own event
                   (21, 10, 1, '2019-12-25 00:00:00'),     -- own comment exactly 7 days before the seed: inside the 7-day window
                   (22, 10, 2, '2019-12-28 00:00:00')      -- comment on user 1's post by user 2 before user 2's account: feedback counts, the actor stays unknown
                   ) AS v(a, b, c, d)""")
    con.execute("""CREATE TABLE votes AS SELECT CAST(a AS BIGINT) AS Id, CAST(b AS BIGINT) AS UserId, CAST(c AS BIGINT) AS PostId,
                   CAST(d AS TIMESTAMP) AS CreationDate, CAST(e AS BIGINT) AS VoteTypeId FROM (VALUES
                   (30, CAST(NULL AS BIGINT), 10, '2019-12-26 00:00:00', 2),   -- upvote received on user 1's post
                   (31, 1, CAST(NULL AS BIGINT), '2019-12-30 00:00:00', 8)     -- bounty start cast by user 1
                   ) AS v(a, b, c, d, e)""")
    con.execute("""CREATE TABLE badges AS SELECT CAST(a AS BIGINT) AS Id, CAST(b AS BIGINT) AS UserId, CAST(c AS TIMESTAMP) AS Date
                   FROM (VALUES (40, 1, '2019-12-20 00:00:00')) AS v(a, b, c)""")
    con.execute("""CREATE TABLE postHistory AS SELECT CAST(a AS BIGINT) AS Id, CAST(b AS BIGINT) AS PostId, CAST(c AS BIGINT) AS UserId,
                   CAST(d AS TIMESTAMP) AS CreationDate, CAST(e AS BIGINT) AS PostHistoryTypeId FROM (VALUES
                   (50, 10, 1, '2019-12-27 10:00:00', 5), (51, 10, 1, '2019-12-27 10:00:00', 4),   -- one edit written as two rows
                   (52, 10, 1, '2019-12-20 00:00:00', 2)                                            -- initial body: not an edit
                   ) AS v(a, b, c, d, e)""")
    con.execute("""CREATE TABLE spine AS SELECT CAST(a AS BIGINT) AS uid, TIMESTAMP '2020-01-01' AS seed, 'val' AS split,
                   CAST(b AS INTEGER) AS label FROM (VALUES (1, 1), (2, 0)) AS v(a, b)""")
    features.compute(con, log=lambda *_: None)
    row = lambda uid, cols: [None if v is None else (round(v, 9) if isinstance(v, float) else v) for v in con.execute(
        f"SELECT {', '.join(cols)} FROM features WHERE uid = {uid}").fetchone()]
    u1 = ['r_n_any_total', 'r_n_any_7', 'r_n_any_30', 'r_days_since_last_any', 'r_n_post_30', 'r_n_comment_30', 'f_upvotes_30',
          'f_comments_recv_30', 'n_responders_91', 'c_edits_91', 'c_badges_91', 's_active_days_91', 's_last_gap',
          's_mean_gap_365', 'u_acct_age_days']
    u2 = ['r_n_any_total', 'r_days_since_last_any', 'u_acct_age_days']
    rows_n = con.execute('SELECT count(*), (SELECT count(*) FROM (SELECT DISTINCT uid, seed FROM features)) FROM features').fetchone()
    return [('TST-12', 'features: window edges, the seed instant, a vote at midnight, one edit written as two rows, an unknown actor',
             [4, 4, 4, 1.0, 1, 2, 1, 1, 0, 1, 1, 3, 1.0, 2.0, 365.0], row(1, u1)),
            ('TST-13', 'features: events of an account created after the seed are not known and the account age is NULL',
             [0, None, None], row(2, u2)),
            ('TST-14', 'features: exactly one row per spine row', [2, 2], list(rows_n)),
            ('TST-15', 'meta: the future-derived account flag is 0 for user 1, 1 for user 2, and is not a feature column',
             [0, 1, False], [con.execute('SELECT meta_acct_after_seed FROM meta WHERE uid = 1').fetchone()[0],
                              con.execute('SELECT meta_acct_after_seed FROM meta WHERE uid = 2').fetchone()[0],
                              'meta_acct_after_seed' in [r[0] for r in con.execute('DESCRIBE features').fetchall()]])]


def run(work_dir, label_sql=None):
    """All calibration tests. label_sql is the manifest SQL with its timedelta filled in."""
    os.makedirs(work_dir, exist_ok=True)
    tests = []
    parts = [_keys(work_dir), _fk(), _fanout(), _population(), _seeds(), _compare(), _digest(), _features()]
    if label_sql:                                   # notebooks that did not land the task manifest skip the label-SQL fixture
        parts.insert(3, _labels(label_sql))
    for part in parts:
        tests += part
    return tests
