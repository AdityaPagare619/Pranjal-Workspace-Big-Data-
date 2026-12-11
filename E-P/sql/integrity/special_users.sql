-- The system account and Id -1 (V13). The task SQL excludes Id -1, which is the Community account's
-- id in original Stack Exchange data. After RelBench renumbers keys to 0..n-1, that filter matches
-- nothing, so the Community account can sit inside the task population.
-- columns:
--   Id: user id in this snapshot
--   created: account creation time
--   display_name: public display name of the account
--   posts_owned: posts whose OwnerUserId is this user (full source)
--   comments: comments whose UserId is this user (full source)
--   train_rows: task rows of this user in train
--   train_positives: train rows of this user with contribution = 1
--   val_rows: task rows of this user in val
--   test_rows: task rows of this user in test (keys only)
SELECT
    u.Id,
    CAST(u.CreationDate AS TIMESTAMP)                                                       AS created,
    u.DisplayName                                                                           AS display_name,
    (SELECT count(*) FROM raw_posts p WHERE p.OwnerUserId = u.Id)                           AS posts_owned,
    (SELECT count(*) FROM raw_comments c WHERE c.UserId = u.Id)                             AS comments,
    (SELECT count(*) FROM task_train t WHERE t.OwnerUserId = u.Id)                          AS train_rows,
    (SELECT CAST(coalesce(sum(t.contribution), 0) AS BIGINT) FROM task_train t WHERE t.OwnerUserId = u.Id) AS train_positives,
    (SELECT count(*) FROM task_val v WHERE v.OwnerUserId = u.Id)                            AS val_rows,
    (SELECT count(*) FROM task_test_keys k WHERE k.OwnerUserId = u.Id)                      AS test_rows
FROM raw_users u
WHERE u.DisplayName = 'Community' OR u.Id = -1
