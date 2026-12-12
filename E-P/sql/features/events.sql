-- Every event the features may use, each with the time at which it BECAME KNOWN.
-- known_at = the latest time among the rows the event depends on. Where an event reaches a user through the
-- user's row (posts, comments, votes, edits, badges), the account's creation time is one of them: a post dated
-- before its author's account was attached to that author later (2,271 staged posts), so counting it earlier would
-- tell the model that the account will exist (relbench#402). Feedback also needs the post it is about.
-- Strict rule used by every feature: known_at < seed. Vote times are dates (midnight), so a vote stamped on the seed day
-- is excluded, which is correct: it happened during that day, after the seed instant.
-- An edit is one event per (post, user, time) however many revision rows wrote it (half of postHistory shares a timestamp).
-- columns:
--   uid: the user the event belongs to (the author, or the recipient of the feedback)
--   kind: question | answer | post_other | comment | vote_cast | upvote | downvote | accepted | vote_other | comment_received | answer_received | edit | moderation | badge
--   actor: the other user, for comment_received and answer_received. NULL for other kinds and when the actor's account was created after the event (the actor was not yet a known user, so it stays unknown for every seed)
--   ref: the id of the row that is the event (post, comment, vote, badge id), or the post id for edit and moderation
--   known_at: when the event became known (microseconds, naive UTC)
SELECT uid, kind, actor, ref, CAST(known_at AS TIMESTAMP) AS known_at
FROM (
    SELECT p.OwnerUserId AS uid,
           CASE p.PostTypeId WHEN 1 THEN 'question' WHEN 2 THEN 'answer' ELSE 'post_other' END AS kind,
           CAST(NULL AS BIGINT) AS actor, p.Id AS ref,
           greatest(p.CreationDate, u.CreationDate) AS known_at
    FROM posts p JOIN users u ON u.Id = p.OwnerUserId
    UNION ALL
    SELECT c.UserId, 'comment', CAST(NULL AS BIGINT), c.Id, greatest(c.CreationDate, u.CreationDate)
    FROM comments c JOIN users u ON u.Id = c.UserId
    UNION ALL
    SELECT v.UserId, 'vote_cast', CAST(NULL AS BIGINT), v.Id, greatest(v.CreationDate, u.CreationDate)
    FROM votes v JOIN users u ON u.Id = v.UserId
    UNION ALL
    SELECT p.OwnerUserId,
           CASE v.VoteTypeId WHEN 2 THEN 'upvote' WHEN 3 THEN 'downvote' WHEN 1 THEN 'accepted' ELSE 'vote_other' END,
           CAST(NULL AS BIGINT), v.Id, greatest(v.CreationDate, p.CreationDate, u.CreationDate)
    FROM votes v JOIN posts p ON p.Id = v.PostId JOIN users u ON u.Id = p.OwnerUserId
    UNION ALL
    SELECT p.OwnerUserId, 'comment_received', CASE WHEN uc.CreationDate <= c.CreationDate THEN c.UserId END, c.Id,
           greatest(c.CreationDate, p.CreationDate, u.CreationDate)
    FROM comments c JOIN posts p ON p.Id = c.PostId JOIN users u ON u.Id = p.OwnerUserId LEFT JOIN users uc ON uc.Id = c.UserId
    WHERE c.UserId IS DISTINCT FROM p.OwnerUserId
    UNION ALL
    SELECT q.OwnerUserId, 'answer_received', CASE WHEN ua.CreationDate <= a.CreationDate THEN a.OwnerUserId END, a.Id,
           greatest(a.CreationDate, q.CreationDate, u.CreationDate)
    FROM posts a JOIN posts q ON q.Id = a.ParentId JOIN users u ON u.Id = q.OwnerUserId LEFT JOIN users ua ON ua.Id = a.OwnerUserId
    WHERE a.PostTypeId = 2 AND a.OwnerUserId IS DISTINCT FROM q.OwnerUserId
    UNION ALL
    SELECT uid, kind, CAST(NULL AS BIGINT), ref, known_at
    FROM (
        SELECT DISTINCT h.UserId AS uid,
               CASE WHEN h.PostHistoryTypeId IN (4, 5, 6) THEN 'edit' ELSE 'moderation' END AS kind,
               h.PostId AS ref, greatest(h.CreationDate, u.CreationDate) AS known_at
        FROM postHistory h JOIN users u ON u.Id = h.UserId
        WHERE h.PostHistoryTypeId IN (4, 5, 6, 10, 11, 12, 13, 14)
    )
    UNION ALL
    SELECT b.UserId, 'badge', CAST(NULL AS BIGINT), b.Id, greatest(b.Date, u.CreationDate)
    FROM badges b JOIN users u ON u.Id = b.UserId
)
