"""Layer 6: metrics, bootstrap, the ablation ladder and the shared prediction schema. No data access here.

Metrics are implemented twice (rank-based and scikit-learn) and a check requires them to agree: a metric bug would
otherwise move every number in the project. AUPRC is reported next to AUROC because the base rate is 2.8% on val.
"""
import numpy as np
import pandas as pd

from . import features as F

ROUNDS, EARLY = 600, 40
LGB = dict(objective='binary', metric='auc', learning_rate=0.08, num_leaves=63, min_data_in_leaf=200,
           feature_fraction=0.8, bagging_fraction=0.8, bagging_freq=1, lambda_l2=5.0, max_bin=127,
           num_threads=2, verbosity=-1, seed=7, deterministic=True, force_row_wise=True)

FAMILY = {fam: [f.name for f in F.FEATURES if f.family == fam] for fam in F.FAMILIES}
FAMILY['neighbours'] = FAMILY['neighbours'] + [f.name for f in F.PARTNER]
RAW = FAMILY['user']                                                      # EP-RAW: what the users table alone can say
LADDER = [('EP-RAW', ['user']), ('+recency', ['user', 'recency']), ('+shape', ['user', 'recency', 'shape']),
          ('+feedback', ['user', 'recency', 'shape', 'feedback']),
          ('+neighbours', ['user', 'recency', 'shape', 'feedback', 'neighbours']),
          ('EP-OWN', ['user', 'recency', 'shape', 'feedback', 'neighbours', 'context'])]


def columns_of(families):
    return [c for fam in families for c in FAMILY[fam]]


def auroc(y, s):
    """Rank-based AUROC with ties averaged."""
    from scipy.stats import rankdata
    y, s = np.asarray(y), np.asarray(s, dtype=float)
    pos = y == 1
    n1, n0 = int(pos.sum()), int((~pos).sum())
    if n1 == 0 or n0 == 0:
        return float('nan')
    return float((rankdata(s)[pos].sum() - n1 * (n1 + 1) / 2) / (n1 * n0))


def metrics(y, p):
    from sklearn.metrics import average_precision_score, brier_score_loss, log_loss, roc_auc_score
    y, p = np.asarray(y), np.clip(np.asarray(p, dtype=float), 1e-9, 1 - 1e-9)
    k = max(1, int(0.01 * len(y)))
    top = np.argsort(-p)[:k]
    return {'rows': int(len(y)), 'positives': int(y.sum()), 'base_rate': float(y.mean()),
            'auroc': float(roc_auc_score(y, p)), 'auprc': float(average_precision_score(y, p)),
            'logloss': float(log_loss(y, p)), 'brier': float(brier_score_loss(y, p)),
            'precision_at_1pct': float(y[top].mean())}


def bootstrap_diff(y, a, b, n=300, seed=11):
    """Paired bootstrap of AUROC(a) - AUROC(b) over resampled rows (one row per user on val, so rows are users)."""
    rng = np.random.default_rng(seed)
    y, a, b = np.asarray(y), np.asarray(a), np.asarray(b)
    diffs = np.empty(n)
    for i in range(n):
        idx = rng.integers(0, len(y), len(y))
        diffs[i] = auroc(y[idx], a[idx]) - auroc(y[idx], b[idx])
    return float(diffs.mean()), float(np.quantile(diffs, 0.025)), float(np.quantile(diffs, 0.975))


def bootstrap_ci(y, p, n=300, seed=11):
    rng = np.random.default_rng(seed)
    y, p = np.asarray(y), np.asarray(p)
    v = [auroc(y[i], p[i]) for i in (rng.integers(0, len(y), len(y)) for _ in range(n))]
    return float(np.quantile(v, 0.025)), float(np.quantile(v, 0.975))


def calibration_table(y, p, bins=10):
    d = pd.DataFrame({'y': np.asarray(y), 'p': np.asarray(p)})
    d['bin'] = pd.qcut(d['p'].rank(method='first'), bins, labels=False)
    out = d.groupby('bin').agg(rows=('y', 'size'), mean_predicted=('p', 'mean'), observed_rate=('y', 'mean')).reset_index()
    return out


def prior_shift(p, pi_from, pi_to):
    """Move probabilities from one base rate to another by adjusting the log-odds (a known base rate, no labels used)."""
    p = np.clip(np.asarray(p, dtype=float), 1e-9, 1 - 1e-9)
    z = np.log(p / (1 - p)) + np.log(pi_to / (1 - pi_to)) - np.log(pi_from / (1 - pi_from))
    return 1 / (1 + np.exp(-z))


def days_like(name):
    return '_days_since' in name or name in ('u_acct_age_days', 's_mean_gap_365', 's_max_gap_365', 's_last_gap')


def linear_prep(train, others, names):
    """Logistic regression inputs. Every column that has NULLs in train gets an indicator; a NULL "days since" becomes
    3650 days and any other NULL becomes 0. Counts and days go through log1p (the trend through a signed log), shares stay
    as they are, and everything is standardised with the TRAIN mean and standard deviation only."""
    null_cols = [c for c in names if train[c].isna().any()]

    def one(df):
        out = {}
        for c in names:
            v = df[c].astype('float64')
            if c in null_cols:
                out[c + '__null'] = v.isna().astype('float64')
            v = v.fillna(3650.0 if days_like(c) else 0.0)
            if c.endswith('_share_91'):
                out[c] = v
            elif c == 's_trend_91':
                out[c] = np.sign(v) * np.log1p(v.abs())
            else:
                out[c] = np.log1p(v.clip(lower=0))
        return pd.DataFrame(out)

    a = one(train)
    mu, sd = a.mean(), a.std().replace(0, 1)
    return (a - mu) / sd, [(one(o) - mu) / sd for o in others]


def fit_lgbm(Xtr, ytr, Xin, yin, rounds=ROUNDS, params=None):
    """Early-stop on an inner temporal hold-out (the last train seeds), then refit on all training rows."""
    import lightgbm as lgb
    p = {**LGB, **(params or {})}
    dtr, din = lgb.Dataset(Xtr, ytr), lgb.Dataset(Xin, yin)
    probe = lgb.train(p, dtr, num_boost_round=rounds, valid_sets=[din], callbacks=[lgb.early_stopping(EARLY, verbose=False)])
    return probe.best_iteration


def refit(X, y, rounds, params=None):
    import lightgbm as lgb
    return lgb.train({**LGB, **(params or {})}, lgb.Dataset(X, y), num_boost_round=max(20, int(rounds * 1.1)))


def prediction_frame(df, score, prob, split, model_id, run_id, revision, task_version, with_label):
    """The shared output contract (CONTRACT section 12) for one split."""
    return pd.DataFrame({
        'run_id': run_id, 'route_id': 'E-P', 'dataset_id': 'rel-stack', 'dataset_revision': revision,
        'task_id': 'user-engagement', 'task_version': task_version, 'split': split,
        'example_id': df['uid'].astype(str) + '|' + df['seed'].dt.strftime('%Y-%m-%d'),
        'entity_type': 'users', 'entity_key': df['uid'].astype('int64'), 'prediction_cutoff': df['seed'],
        'label': df['label'].astype('float64') if with_label else np.nan,
        'score': np.asarray(score, dtype='float64'), 'probability': np.asarray(prob, dtype='float64'), 'model_id': model_id})
