-- The system account ('Community') and a user with Id -1 (V13, Q3). The task SQL excludes Id -1, which is the
-- Community account in original Stack Exchange data. RelBench renumbers keys to 0..n-1, so that filter can
-- match nothing and the Community account may sit inside the task population.
-- The account is found in the landed source (DisplayName is text and is not staged); every count is taken
-- from the staged layer, which is what downstream code sees.
-- columns:
--   Id: user id in this snapshot
--   created: account creation time
--   display_name: public display name of the account
--   posts_owned: staged posts whose OwnerUserId is this user
--   comments: staged comments whose UserId is this user
--   train_rows: task rows of this user in train
--   train_positives: train rows of this user with contribution = 1
--   val_rows: task rows of this user in val
--   test_rows: task rows of this user in test (keys only)
SELECT
    u.Id,
    CAST(u.CreationDate AS TIMESTAMP)                                                       AS created,
    u.DisplayName                                                                           AS display_name,
    (SELECT count(*) FROM posts p WHERE p.OwnerUserId = u.Id)                               AS posts_owned,
    (SELECT count(*) FROM comments c WHERE c.UserId = u.Id)                                 AS comments,
    (SELECT count(*) FROM task_train t WHERE t.OwnerUserId = u.Id)                          AS train_rows,
    (SELECT CAST(coalesce(sum(t.contribution), 0) AS BIGINT) FROM task_train t WHERE t.OwnerUserId = u.Id) AS train_positives,
    (SELECT count(*) FROM task_val v WHERE v.OwnerUserId = u.Id)                            AS val_rows,
    (SELECT count(*) FROM task_test_keys k WHERE k.OwnerUserId = u.Id)                      AS test_rows
FROM raw_users u
WHERE u.DisplayName = 'Community' OR u.Id = -1
ORDER BY u.Id
