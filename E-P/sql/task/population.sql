-- The user-engagement population at one seed, taken from the manifest's ACTIVE_USERS step: every user
-- except Id -1 with at least one post, attributable vote or comment dated at or before the seed.
-- An inner join keeps a user exactly when the manifest's count(distinct a.id) >= 1. No label window
-- is computed, and staged data ends at the test cutoff, so this query cannot yield a test label (D3).
-- Params: seed
WITH all_engagement AS (
    SELECT Id AS id, OwnerUserId AS userid, CreationDate AS creationdate FROM posts
    UNION
    SELECT Id, UserId, CreationDate FROM votes
    UNION
    SELECT Id, UserId, CreationDate FROM comments
)
SELECT DISTINCT u.Id AS OwnerUserId
FROM users u
JOIN all_engagement a ON a.userid = u.Id AND a.creationdate <= TIMESTAMP '{seed}'
WHERE u.Id <> -1
