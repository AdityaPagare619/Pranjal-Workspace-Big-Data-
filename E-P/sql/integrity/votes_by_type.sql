-- Which vote types carry a voter, a post and a time of day, in the staged layer (V14, V27).
-- Stack Exchange dumps hide voters except on some vote types; vote times are stored as dates.
-- columns:
--   VoteTypeId: vote type code
--   rows: votes of this type
--   with_user: votes whose UserId is not NULL, i.e. the voter is known
--   with_post: votes whose PostId is not NULL
--   with_time_of_day: votes whose time is not exactly midnight
SELECT
    VoteTypeId,
    count(*)                                                                    AS rows,
    count(UserId)                                                               AS with_user,
    count(PostId)                                                               AS with_post,
    count(*) FILTER (WHERE CAST(CreationDate AS TIMESTAMP) <> date_trunc('day', CAST(CreationDate AS TIMESTAMP))) AS with_time_of_day
FROM votes
GROUP BY VoteTypeId
ORDER BY VoteTypeId
