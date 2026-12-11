-- Task rows whose user has no account row, and rows whose account is dated after the seed (relbench#402),
-- per split, on the staged layer. Staging ends at the test seed, so a test row can never have its account
-- after the seed: the check is a guard, not a finding.
-- columns:
--   split: train, val or test
--   rows: task rows in the staged file
--   orphan_rows: task rows whose OwnerUserId matches no row of staged users
--   rows_before_account: task rows whose user's account is created after the seed
--   users_before_account: distinct users in those rows
--   max_days_before_account: most days between a seed and the later account creation of its user; empty when no row qualifies
WITH t AS (
    SELECT 'train' AS split, "timestamp", OwnerUserId FROM task_train
    UNION ALL SELECT 'val',  "timestamp", OwnerUserId FROM task_val
    UNION ALL SELECT 'test', "timestamp", OwnerUserId FROM task_test_keys
)
SELECT
    t.split,
    count(*)                                                                          AS rows,
    count(*) FILTER (WHERE u.Id IS NULL)                                              AS orphan_rows,
    count(*) FILTER (WHERE u.CreationDate > t."timestamp")                            AS rows_before_account,
    count(DISTINCT t.OwnerUserId) FILTER (WHERE u.CreationDate > t."timestamp")       AS users_before_account,
    max(date_diff('day', CAST(t."timestamp" AS TIMESTAMP), CAST(u.CreationDate AS TIMESTAMP)))
        FILTER (WHERE u.CreationDate > t."timestamp")                                 AS max_days_before_account
FROM t
LEFT JOIN users u ON u.Id = t.OwnerUserId
GROUP BY t.split
ORDER BY CASE t.split WHEN 'train' THEN 1 WHEN 'val' THEN 2 ELSE 3 END
