-- Seeds regenerated from RelBench's rule instead of copied from the task files
-- (relbench/base/task_base.py, _get_table): train seeds run from val - timedelta backwards in steps of
-- timedelta while not before the database's earliest timestamp; then the val seed.
-- Params: val_seed, days, min_ts (a query returning the earliest time over all staged tables)
-- columns:
--   timestamp: seed time
WITH bounds AS (SELECT ({min_ts}) AS min_ts)
SELECT CAST(TIMESTAMP '{val_seed}' - to_days(CAST({days} * r.k AS INTEGER)) AS TIMESTAMP) AS "timestamp"
FROM range(1, 1000) AS r(k), bounds
WHERE TIMESTAMP '{val_seed}' - to_days(CAST({days} * r.k AS INTEGER)) >= bounds.min_ts
UNION ALL
SELECT TIMESTAMP '{val_seed}'
