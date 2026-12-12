"""Layer 5: point-in-time features, one row per task example (user, seed).

Design (each point is a constraint measured in layers 2 and 3, see docs/constraints.md):
* The spine is the union of the three task files, so the key set equals the shipped task keys exactly (FEAT-01).
* The feature table holds only what is knowable at the seed. Facts derived from the future (an account created after the seed)
  live in the separate `meta` table and are never model inputs.
* Every event carries known_at, the latest time of the rows it depends on (sql/features/events.sql). A feature uses an
  event only if known_at < seed (strict). Windows are [seed - w, seed): lower bound inclusive.
* Counts are 0 when there is no event in the window; "days since" is NULL when there was never one. These two are kept
  apart on purpose (zero means none in the window, NULL means never).
* One family (rung of the ablation ladder) is one SQL statement built from FEATURES below, so the feature register, the
  SQL and the tests cannot drift apart. Each family is a table named feat_<family>; `features` joins them.
* Truncation invariance proves the rule: features recomputed from tables physically cut at the seed equal the ones
  computed from the full staged data. Any join path that reaches the future makes this test fail.
"""
import os
from collections import namedtuple

from . import sql
from .store import TABLES

Feature = namedtuple('Feature', 'name family expr source definition')

OWN = ('question', 'answer', 'post_other', 'comment', 'vote_cast')
POST = ('question', 'answer', 'post_other')
FEEDBACK = ('upvote', 'downvote', 'accepted', 'comment_received', 'answer_received')
RESPONSE = ('comment_received', 'answer_received')


def _in(kinds):
    return ', '.join(f"'{k}'" for k in kinds)


def _win(w):
    return f"e.known_at >= s.seed - INTERVAL {w} DAY"


def _count(kinds, w=None):
    cond = [f"e.kind IN ({_in(kinds)})"] + ([_win(w)] if w else [])
    return f"count(e.uid) FILTER (WHERE {' AND '.join(cond)})"


def _since(kinds, fn='max'):
    return f"EPOCH(s.seed - {fn}(e.known_at) FILTER (WHERE e.kind IN ({_in(kinds)}))) / 86400.0"


def _spec():
    f = []
    add = lambda name, fam, expr, src, text: f.append(Feature(name, fam, expr, src, text))
    # rung 0 · the user row (what the raw-table baseline can see)
    add('u_acct_age_days', 'user', "CASE WHEN u.CreationDate < s.seed THEN EPOCH(s.seed - CAST(u.CreationDate AS TIMESTAMP)) / 86400.0 END", 'users',
        'days from account creation to the seed; NULL when the account is created at or after the seed (#402)')
    # rung 1 · recency and frequency of the user's own engagement (posts, comments, voter-attributed votes)
    add('r_days_since_last_any', 'recency', _since(OWN), 'ev', 'days from the last own event (post, comment or attributable vote) to the seed; NULL = never')
    add('r_days_since_last_post', 'recency', _since(POST), 'ev', 'days since the last post of any type; NULL = never')
    add('r_days_since_last_answer', 'recency', _since(('answer',)), 'ev', 'days since the last answer; NULL = never')
    add('r_days_since_last_comment', 'recency', _since(('comment',)), 'ev', 'days since the last comment; NULL = never')
    add('r_days_since_first_any', 'recency', _since(OWN, 'min'), 'ev', 'days since the first own event (activity tenure); NULL = never')
    for w in (7, 30, 91, 182, 365):
        add(f'r_n_any_{w}', 'recency', _count(OWN, w), 'ev', f'own events in the {w} days before the seed')
    add('r_n_any_total', 'recency', _count(OWN), 'ev', 'own events before the seed, all time')
    for label, kinds in (('post', POST), ('answer', ('answer',)), ('question', ('question',)), ('comment', ('comment',))):
        for w in (30, 91, 365):
            add(f'r_n_{label}_{w}', 'recency', _count(kinds, w), 'ev', f'{label}s in the {w} days before the seed')
    # rung 2 · temporal shape (gaps and regularity of the own events)
    add('s_active_days_91', 'shape', f"count(DISTINCT CAST(e.known_at AS DATE)) FILTER (WHERE {_win(91)})", 'own_gaps', 'distinct calendar days with an own event in the last 91 days')
    add('s_active_days_365', 'shape', f"count(DISTINCT CAST(e.known_at AS DATE)) FILTER (WHERE {_win(365)})", 'own_gaps', 'distinct calendar days with an own event in the last 365 days')
    add('s_active_weeks_26', 'shape', f"count(DISTINCT date_trunc('week', e.known_at)) FILTER (WHERE {_win(182)})", 'own_gaps', 'distinct weeks with an own event in the last 26 weeks')
    add('s_n_prev91', 'shape', f"count(e.uid) FILTER (WHERE {_win(182)} AND e.known_at < s.seed - INTERVAL 91 DAY)", 'own_gaps', 'own events in the 91 days before the last 91 days')
    add('s_trend_91', 'shape', f"count(e.uid) FILTER (WHERE {_win(91)}) - count(e.uid) FILTER (WHERE {_win(182)} AND e.known_at < s.seed - INTERVAL 91 DAY)", 'own_gaps', 'events in the last 91 days minus events in the 91 days before them')
    add('s_mean_gap_365', 'shape', f"avg(e.gap) FILTER (WHERE {_win(365)})", 'own_gaps', 'mean days between consecutive own events, over events of the last 365 days; NULL when none')
    add('s_max_gap_365', 'shape', f"max(e.gap) FILTER (WHERE {_win(365)})", 'own_gaps', 'longest silence (days) before an own event of the last 365 days; NULL when none')
    add('s_last_gap', 'shape', "arg_max(e.gap, e.seq)", 'own_gaps', 'days between the last own event and the one before it; NULL when fewer than two events')
    # rung 3 · feedback received on the user's own posts (two hops: user to post to other users)
    for w in (30, 91, 365):
        add(f'f_upvotes_{w}', 'feedback', _count(('upvote',), w), 'ev', f'upvotes received on own posts in the last {w} days')
        add(f'f_comments_recv_{w}', 'feedback', _count(('comment_received',), w), 'ev', f'comments by other users on own posts in the last {w} days')
        add(f'f_answers_recv_{w}', 'feedback', _count(('answer_received',), w), 'ev', f'answers by other users to own questions in the last {w} days')
    for w in (91, 365):
        add(f'f_downvotes_{w}', 'feedback', _count(('downvote',), w), 'ev', f'downvotes received on own posts in the last {w} days')
        add(f'f_accepted_{w}', 'feedback', _count(('accepted',), w), 'ev', f'own answers accepted in the last {w} days')
    add('f_days_since_last_feedback', 'feedback', _since(FEEDBACK), 'ev', 'days since any feedback arrived on an own post; NULL = never')
    # rung 4a · who responds (the partner-activity part, rung 4b, is built from feat_recency in compute())
    for w in (91, 365):
        add(f'n_responders_{w}', 'neighbours', f"count(DISTINCT e.actor) FILTER (WHERE e.kind IN ({_in(RESPONSE)}) AND {_win(w)})", 'ev', f'distinct other users who commented on or answered own posts in the last {w} days')
    # rung 5 · cross-table context: edits, moderation, badges
    for w in (91, 365):
        add(f'c_edits_{w}', 'context', _count(('edit',), w), 'ev', f'edit events (one per post, user, time) in the last {w} days')
        add(f'c_moderation_{w}', 'context', _count(('moderation',), w), 'ev', f'close, reopen, delete, undelete and lock events in the last {w} days')
        add(f'c_badges_{w}', 'context', _count(('badge',), w), 'ev', f'badges awarded in the last {w} days')
    add('c_badges_total', 'context', _count(('badge',)), 'ev', 'badges awarded before the seed')
    add('c_days_since_last_edit', 'context', _since(('edit',)), 'ev', 'days since the last edit; NULL = never')
    add('c_days_since_last_badge', 'context', _since(('badge',)), 'ev', 'days since the last badge; NULL = never')
    add('c_badge_days_365', 'context', f"count(DISTINCT CAST(e.known_at AS DATE)) FILTER (WHERE e.kind = 'badge' AND {_win(365)})", 'ev', 'distinct days with a badge in the last 365 days')
    return f


PARTNER = [
    Feature('n_partners_365', 'neighbours', 'count(DISTINCT p.actor)', 'pairs', 'distinct other users who responded to own posts in the last 365 days, as counted for the partner features'),
    Feature('n_partner_days_since_last_mean', 'neighbours', 'avg(fr.r_days_since_last_any)', 'pairs', 'mean over those partners of their days since last own event at the same seed; NULL when no partner is active'),
    Feature('n_partner_active_share_91', 'neighbours', 'avg(CAST(fr.r_n_any_91 > 0 AS DOUBLE))', 'pairs', 'share of those partners with an own event in the last 91 days; NULL when there are no partners'),
]
FEATURES = _spec()
FAMILIES = ['user', 'recency', 'shape', 'feedback', 'neighbours', 'context']
ALL_NAMES = [f.name for f in FEATURES] + [f.name for f in PARTNER]
META = [('meta_acct_after_seed', '1 when the account is created at or after the seed (the 1,626 #402 rows). NOT a feature: it is derived from the future, so it is used only to slice evaluation and to exclude those rows from training'),
        ('meta_is_community', '1 for the Community system account (Id 0, constraints K3). NOT a feature: used only to slice evaluation')]
COMMUNITY_ID = 0


def register():
    """The feature register: one row per feature, generated from the same spec that builds it."""
    return [{'feature_id': f.name, 'family': f.family, 'definition': f.definition,
             'time_rule': 'known_at < seed (strict); windows [seed - w, seed)',
             'null_rule': 'counts are 0 when nothing happened; "days since" and gap features are NULL when never'}
            for f in FEATURES + PARTNER] + [
            {'feature_id': n, 'family': 'meta', 'definition': d, 'time_rule': 'not a model input', 'null_rule': 'never NULL'} for n, d in META]


def _family_sql(family):
    feats = [f for f in FEATURES if f.family == family]
    kinds = {'recency': OWN, 'feedback': FEEDBACK, 'neighbours': RESPONSE,
             'context': ('edit', 'moderation', 'badge'), 'shape': OWN}[family] if family != 'user' else None
    if family == 'user':
        sel = ',\n  '.join(f'{f.expr} AS {f.name}' for f in feats)
        return f'SELECT s.uid, s.seed,\n  {sel}\nFROM spine s JOIN users u ON u.Id = s.uid'
    sel = ',\n  '.join(f'{f.expr} AS {f.name}' for f in feats)
    rel = 'own_gaps' if family == 'shape' else 'ev'
    kind_filter = f"AND e.kind IN ({_in(kinds)})" if rel == 'ev' else ''
    return (f'SELECT s.uid, s.seed,\n  {sel}\nFROM spine s\n'
            f'LEFT JOIN {rel} e ON e.uid = s.uid {kind_filter} AND e.known_at < s.seed\nGROUP BY s.uid, s.seed')


def _partner_sql():
    sel = ',\n  '.join(f'{f.expr} AS {f.name}' for f in PARTNER)
    return ('WITH p AS (\n  SELECT DISTINCT s.uid, s.seed, e.actor\n  FROM spine s JOIN ev e ON e.uid = s.uid '
            f"AND e.kind IN ({_in(RESPONSE)}) AND e.actor IS NOT NULL AND e.known_at < s.seed AND {_win(365)}\n)\n"
            f'SELECT s.uid, s.seed,\n  {sel}\nFROM spine s LEFT JOIN p ON p.uid = s.uid AND p.seed = s.seed\n'
            'LEFT JOIN feat_recency fr ON fr.uid = p.actor AND fr.seed = p.seed\nGROUP BY s.uid, s.seed')


def compute(con, log=print):
    """Build ev, own_gaps, feat_<family> and `features` from the relations users, posts, comments, votes, badges,
    postHistory and `spine (uid, seed, split, label)`. Works on any connection that has those names, which is how the
    truncation test and the fixture tests reuse the production code."""
    con.execute(f'CREATE OR REPLACE TABLE ev AS\n{sql("features/events.sql")}')
    # seq orders events of one user totally (ties at equal times are broken by kind and ref), so "the last gap" is deterministic
    con.execute("CREATE OR REPLACE TABLE own_gaps AS SELECT uid, known_at, row_number() OVER w AS seq, "
                "EPOCH(known_at - lag(known_at) OVER w) / 86400.0 AS gap "
                f"FROM ev WHERE kind IN ({_in(OWN)}) WINDOW w AS (PARTITION BY uid ORDER BY known_at, kind, ref)")
    for family in FAMILIES:
        con.execute(f'CREATE OR REPLACE TABLE feat_{family} AS\n{_family_sql(family)}')
        log(f'  feat_{family}: {con.execute(f"SELECT count(*) FROM feat_{family}").fetchone()[0]:,} rows')
        if family == 'recency':                        # rung 4b reads the recency table of the partners
            con.execute(f'CREATE OR REPLACE TABLE feat_partner AS\n{_partner_sql()}')
    con.execute('CREATE OR REPLACE TABLE meta AS SELECT s.uid, s.seed, CAST(u.CreationDate >= s.seed AS INTEGER) AS meta_acct_after_seed, '
                f'CAST(s.uid = {COMMUNITY_ID} AS INTEGER) AS meta_is_community FROM spine s LEFT JOIN users u ON u.Id = s.uid')
    joins = ''.join(f' LEFT JOIN feat_{fam} ON feat_{fam}.uid = s.uid AND feat_{fam}.seed = s.seed' for fam in FAMILIES + ['partner'])
    cols = ', '.join(ALL_NAMES)
    con.execute(f'CREATE OR REPLACE TABLE features AS SELECT s.uid, s.seed, s.split, s.label, {cols} '
                f'FROM spine s{joins} ORDER BY s.uid, s.seed')


def make_spine(con):
    con.execute("""CREATE OR REPLACE TABLE spine AS
        SELECT OwnerUserId AS uid, CAST("timestamp" AS TIMESTAMP) AS seed, 'train' AS split, CAST(contribution AS INTEGER) AS label FROM task_train
        UNION ALL SELECT OwnerUserId, CAST("timestamp" AS TIMESTAMP), 'val', CAST(contribution AS INTEGER) FROM task_val
        UNION ALL SELECT OwnerUserId, CAST("timestamp" AS TIMESTAMP), 'test', CAST(NULL AS INTEGER) FROM task_test_keys""")


TIME_COL = {'users': 'CreationDate', 'posts': 'CreationDate', 'comments': 'CreationDate', 'votes': 'CreationDate',
            'badges': 'Date', 'postLinks': 'CreationDate', 'postHistory': 'CreationDate'}


def truncation_check(con, stage_dir, work_dir, seeds, log=print):
    """For each seed: cut every staged table at `time < seed` in a fresh connection, recompute the features of that
    seed's rows there, and count rows that differ from the full computation. Returns {seed: differing rows}."""
    import duckdb
    out = {}
    for seed in seeds:
        if con.execute(f"SELECT count(*) FROM spine WHERE seed = TIMESTAMP '{seed}'").fetchone()[0] == 0:
            raise ValueError(f'no task row has seed {seed}: a truncation check on an empty set proves nothing')
        c2 = duckdb.connect()
        c2.execute("SET TimeZone = 'UTC'")
        for t in TABLES:
            c2.execute(f"CREATE TABLE {t} AS SELECT * FROM read_parquet('{stage_dir}/{t}.parquet') "
                       f"WHERE \"{TIME_COL[t]}\" < TIMESTAMP '{seed}'")
        path = os.path.join(work_dir, 'truncated_spine.parquet')
        con.execute(f"COPY (SELECT * FROM spine WHERE seed = TIMESTAMP '{seed}') TO '{path}' (FORMAT PARQUET)")
        c2.execute(f"CREATE TABLE spine AS SELECT * FROM read_parquet('{path}')")
        compute(c2, log=lambda *_: None)
        got = os.path.join(work_dir, 'truncated_features.parquet')
        c2.execute(f"COPY (SELECT * FROM features) TO '{got}' (FORMAT PARQUET)")
        c2.close()
        kinds = {r[0]: r[1] for r in con.execute('DESCRIBE features').fetchall()}
        sel = ', '.join(f'round({c}, 6) AS {c}' if t == 'DOUBLE' else c for c, t in kinds.items())   # float sums can differ in the last digits
        a = f"SELECT {sel} FROM features WHERE seed = TIMESTAMP '{seed}'"
        b = f"SELECT {sel} FROM read_parquet('{got}')"
        diff = con.execute(f"SELECT count(*) FROM (({a} EXCEPT {b}) UNION ALL ({b} EXCEPT {a}))").fetchone()[0]
        out[seed] = diff
        log(f'  truncation check {seed}: {diff} differing rows')
    return out
