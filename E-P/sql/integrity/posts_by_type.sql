-- Which post types have a parent and an owner, in the staged layer (V16).
-- Expected from the dump format: only answers (PostTypeId 2) point to a parent question.
-- columns:
--   PostTypeId: post type code
--   rows: posts of this type
--   with_parent: posts whose ParentId is not NULL
--   with_owner: posts whose OwnerUserId is not NULL
SELECT
    PostTypeId,
    count(*)            AS rows,
    count(ParentId)     AS with_parent,
    count(OwnerUserId)  AS with_owner
FROM posts
GROUP BY PostTypeId
ORDER BY PostTypeId
