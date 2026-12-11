-- Test keys against the population regenerated at the test seed. Users only; no label is involved.
-- Params: population (the query in task/population.sql)
-- columns:
--   test_keys: users in the staged test keys
--   regenerated_population: users the population rule selects at the test seed
--   matched: users in both
--   only_in_test_keys: users in the test keys only
--   only_regenerated: users selected by the rule only
WITH k AS (SELECT OwnerUserId FROM task_test_keys),
     p AS ({population})
SELECT
    count(k.OwnerUserId)                                                            AS test_keys,
    count(p.OwnerUserId)                                                            AS regenerated_population,
    count(*) FILTER (WHERE k.OwnerUserId IS NOT NULL AND p.OwnerUserId IS NOT NULL) AS matched,
    count(*) FILTER (WHERE p.OwnerUserId IS NULL)                                   AS only_in_test_keys,
    count(*) FILTER (WHERE k.OwnerUserId IS NULL)                                   AS only_regenerated
FROM k
FULL OUTER JOIN p ON p.OwnerUserId = k.OwnerUserId
