# rel-stack — database understanding

**Status:** tables, columns, types, row counts and null counts are verified from parquet footers by step 1.1 (run 1.1b; write-up in PR-001; both in `phases/phase_1_source_and_task_lock/layer_1_contract_and_source_lock/step_1_1_source_lock_and_inventory/`; per-column record in `docs/data_dictionary_v0.csv`). Task facts from step 1.2 (run 1.2a) are in PR-002 and get merged here when PR-002 is approved. Keys, joins, time ranges, code values and the label were verified by run 1.3a (PR-003). Every verified constraint, with its evidence and the rule it implies, is in `constraints.md`; this file explains the database, that one lists what binds us. Open items are tracked in `verification_register.md`.

## 1. Identity card
| Field | Value |
|---|---|
| Benchmark | RelBench v1 |
| Database | `rel-stack` |
| Domain | A Stack Exchange Q&A site: users, posts, comments, votes, badges, post links, post edit history |
| Which site | stats.stackexchange.com (Cross Validated): the RelBench paper says "we use the stats-exchange site" [V04 verified] |
| Upstream history | Added 2026-06-10; `users.ProfileImageUrl` (all-NaN) dropped in `4ad3eaf` (2026-06-12, #373); user-engagement labels only re-sorted since (`0aee18f`); task split sizes equal the paper's |
| Link | https://huggingface.co/datasets/stanford-star/relbench-v1/tree/main/rel-stack |
| Pinned commit | `21d7284df2a9621c71f21bc4a1a30b7e8effb8dd` |
| Size | 7 tables, 50 columns, 5,399,818 rows, 1,043,682,616 bytes (995.3 MB) of parquet (verified, step 1.1) |
| Licence | Content: CC BY-SA 4.0, older posts CC BY-SA 2.5/3.0 (per row in `ContentLicense`). RelBench's conversion, tasks and splits: CDLA-Permissive-2.0 (verified, step 1.1) |
| Official metric | `roc_auc` (verified from `STATS/tasks.parquet`, step 1.1) |
| Our task | `user-engagement`, binary: will a user post, comment or vote in the next 91 days? |
| Shared with E-A | Same commit, task, splits and evaluator. Feature and graph code stay separate. |

## 2. What the cloned folder `RDL/repo` is
It is the Git repository behind the Hugging Face dataset page. It holds 7 RelBench v1 databases (rel-amazon, rel-avito, rel-event, rel-f1, rel-hm, rel-stack, rel-trial). Each one has the same layout:

| Path | What it is |
|---|---|
| `manifest.yaml` | Official description: tables, primary keys, foreign keys, time columns, val/test cut dates |
| `schema.svg` | Official ER diagram |
| `db/*.parquet` | The tables |
| `tasks/<task>/manifest.yaml` | Task definition, including the SQL that builds the labels |
| `tasks/<task>/{train,val,test}.parquet` | The task's example rows |

We cloned with Git LFS downloads turned off. Every `.parquet` on disk is therefore a ~130-byte text pointer that stores the real file's size and SHA-256. That gave us the checksums for the source lock (`configs/dataset.yaml`) without downloading anything. The real bytes stay on Hugging Face and are read from Colab.

We use only `rel-stack`. The other six databases are out of scope for E-P.

## 3. Five ideas we use everywhere
- **Grain:** what one row means. One `votes` row is one vote event; one `users` row is one account.
- **Primary key (PK):** the column that uniquely identifies a row. Every table here declares `Id`.
- **Foreign key (FK):** a column that points to a PK in another table, e.g. `comments.UserId → users.Id`.
- **Cardinality:** how many child rows one parent can have. Every FK here is expected to be one-to-many.
- **Entity vs event tables:** `users` and `posts` describe things. `votes`, `comments`, `badges`, `postLinks` and `postHistory` record things that happened, each with a time column. (`posts` is both: a thing with a creation time.)

## 4. ER diagram
Official diagram: open `RDL/repo/rel-stack/schema.svg` in a browser.

Mermaid version (if your viewer doesn't render it, paste the block into https://mermaid.live). The parent side follows the step 1.1 null counts. `||` = the FK column has no nulls, so every child row points to a parent (mandatory participation; orphans are still checked in 1.3). `|o` = the FK column has nulls (optional). The task line stays `|o` until step 1.2 counts its nulls.

```mermaid
erDiagram
    users |o--o{ posts       : "posts.OwnerUserId (1.4% null)"
    users |o--o{ comments    : "comments.UserId (1.6% null)"
    users |o--o{ votes       : "votes.UserId (99.6% null)"
    users ||--o{ badges      : "badges.UserId (0 null)"
    users |o--o{ postHistory : "postHistory.UserId (6.2% null)"
    posts |o--o{ posts       : "posts.ParentId (answer to question, 51.1% null)"
    posts ||--o{ comments    : "comments.PostId (0 null)"
    posts |o--o{ votes       : "votes.PostId (8.6% null)"
    posts ||--o{ postHistory : "postHistory.PostId (0 null)"
    posts |o--o{ postLinks   : "postLinks.PostId (19.7% null)"
    posts |o--o{ postLinks   : "postLinks.RelatedPostId (2.2% null)"
    users |o--o{ task_user_engagement : "task.OwnerUserId (nulls: step 1.2)"

    users {
        int Id PK
        timestamp CreationDate "time col"
        float AccountId
        str DisplayName
        str Location
        str WebsiteUrl
        str AboutMe
    }
    posts {
        int Id PK
        int OwnerUserId FK
        int ParentId FK
        timestamp CreationDate "time col"
        int PostTypeId
        str OwnerDisplayName
        str Title
        str Tags
        str ContentLicense
        str Body
    }
    comments {
        int Id PK
        int PostId FK
        int UserId FK
        timestamp CreationDate "time col"
        str ContentLicense
        str UserDisplayName
        str Text
    }
    votes {
        int Id PK
        int UserId FK
        int PostId FK
        timestamp CreationDate "time col"
        int VoteTypeId
    }
    badges {
        int Id PK
        int UserId FK
        timestamp Date "time col"
        int Class
        str Name
        bool TagBased
    }
    postLinks {
        int Id PK
        int PostId FK
        int RelatedPostId FK
        timestamp CreationDate "time col"
        int LinkTypeId
    }
    postHistory {
        int Id PK
        int PostId FK
        int UserId FK
        timestamp CreationDate "time col"
        int PostHistoryTypeId
        str UserDisplayName
        str ContentLicense
        str RevisionGUID
        str Text
        str Comment
    }
    task_user_engagement {
        timestamp timestamp "seed time"
        int OwnerUserId FK
        int contribution "label 0 or 1"
    }
```

## 5. Table cards (row and column counts verified in step 1.1; grain statements to confirm with key checks in 1.3)
| Table | Grain: one row is… | PK | FKs | Time column | Rows | Cols | File |
|---|---|---|---|---|---|---|---|
| users | one account | Id | — | CreationDate | 333,784 | 7 | 19.5 MB |
| posts | one question, answer or wiki post | Id | OwnerUserId→users, ParentId→posts | CreationDate | 415,913 | 10 | 296.7 MB |
| comments | one comment on a post | Id | PostId→posts, UserId→users | CreationDate | 794,597 | 7 | 121.3 MB |
| votes | one vote on a post | Id | PostId→posts, UserId→users | CreationDate | 1,673,836 | 5 | 13.0 MB |
| badges | one badge awarded to a user | Id | UserId→users | Date | 590,833 | 6 | 9.1 MB |
| postLinks | one link from a post to another post | Id | PostId→posts, RelatedPostId→posts | CreationDate | 103,969 | 5 | 2.2 MB |
| postHistory | one recorded revision or event on a post | Id | PostId→posts, UserId→users | CreationDate | 1,486,886 | 10 | 533.6 MB |

Profile columns in `users` (DisplayName, Location, WebsiteUrl, AboutMe) are the snapshot's current values, with no history. That matters for leakage later, not now.

## 6. Relationships (11 foreign keys)
Each is expected to be one-to-many. Step 1.3 measures, for each: null FK %, orphan % (a non-null value with no parent row), and children per parent (min, median, p95, p99, max) [V11, V12].

| # | Child column → parent | Meaning |
|---|---|---|
| R1 | posts.OwnerUserId → users.Id | who wrote the post |
| R2 | posts.ParentId → posts.Id | which question an answer belongs to (expected null for questions) [V16] |
| R3 | comments.PostId → posts.Id | the post the comment is on |
| R4 | comments.UserId → users.Id | who commented |
| R5 | votes.PostId → posts.Id | the post voted on |
| R6 | votes.UserId → users.Id | who voted; probably filled only for some vote types [V14] |
| R7 | badges.UserId → users.Id | who earned the badge |
| R8 | postLinks.PostId → posts.Id | the post that links |
| R9 | postLinks.RelatedPostId → posts.Id | the post linked to (second FK to the same table) |
| R10 | postHistory.PostId → posts.Id | the post that changed |
| R11 | postHistory.UserId → users.Id | who made the change |

## 7. Coded columns
The observed values are verified (run 1.3a, `code_values.csv`). Their meanings come from the Stack Exchange data-dump documentation (https://meta.stackexchange.com/questions/2677), which I could not open, so the meanings remain recollection [V15]. Two corrections came from the data: no vote type 5 exists, and only vote type 8 carries a voter.

| Column | Values |
|---|---|
| posts.PostTypeId | 1 question, 2 answer, 3–8 tag wikis, nominations and other special posts |
| votes.VoteTypeId | 1 accepted answer, 2 upvote, 3 downvote, 5 favorite, 8 bounty start, 9 bounty close, others (close, reopen, spam, deletion) |
| badges.Class | 1 gold, 2 silver, 3 bronze |
| postLinks.LinkTypeId | 1 linked, 3 duplicate |
| postHistory.PostHistoryTypeId | 1–3 initial title/body/tags, 4–6 edits, 10+ close, reopen, delete, lock and similar events |
| user Id -1 | the "Community" system account; the task SQL excludes it [V13] |

Verified [V14]: public dumps keep votes anonymous, and in this snapshot only bounty-start votes (type 8) carry a voter: 5,182 of 1,317,876 staged votes (0.39%). "A user's votes" therefore means almost nothing for the label; votes received on a user's posts are the useful signal.

## 8. The task: user-engagement
**One task row** `(timestamp, OwnerUserId, contribution)` means: standing at seed time `timestamp`, did user `OwnerUserId` make at least one post, vote or comment in the next 91 days? `contribution` is 1 or 0. The prediction key is the pair `(OwnerUserId, timestamp)`, not the user alone, because one user appears at many seed times.

The official SQL (in `tasks/user-engagement/manifest.yaml`), step by step:
1. `ALL_ENGAGEMENT`: put posts (by `OwnerUserId`), votes (by `UserId`) and comments (by `UserId`) into one list of `(id, userid, creationdate)`.
2. `ACTIVE_USERS`: for every seed time × every user except Id -1, count that user's engagements dated **at or before** the seed time.
3. Population: keep only users with at least one such engagement. A user with no history before the seed is not in the task.
4. Label: 1 if the user has any engagement with `seed < creationdate ≤ seed + 91 days`, else 0.

Timeline from `manifest.yaml`:

```
train seeds ......... every 91 days?, all before 2020-10-01        (exact list: step 1.2) [V20, V23]
val seed   2020-10-01  label window (2020-10-01, 2020-12-31]
test seed  2021-01-01  label window (2021-01-01, 2021-04-02]        → data must reach 2021-04-02 [V17]
```

**Known upstream issue** (relbench#402, flagged inside the manifest): step 2 does not check that the user's account existed at the seed time. Upstream kept it for comparability. It matters only when an engagement is dated before the user's own account. Run 1.3a measured it: 1,613 train and 13 val task rows come from posts, edits and comments dated before their author's account (constraints T5, T6) [V18, V26]. We do not change the labels (shared contract §3).

**Time-rule interplay:** the population uses "at or before seed" (≤). Our feature rule is "strictly before seed" (<). An event exactly at the seed time counts for population membership but not for our features. It is harmless for leakage. I'm noting it so nobody is surprised later.

## 9. Where the repository already disagrees with our docs
| Topic | Our docs say | The pinned repository says | What it means for us |
|---|---|---|---|
| Horizon | CONTRACT.md, E-P spec, E-A spec v3, dataset README table: "next 2 years" | Task manifest: `timedelta: 91 days`, "next 3 months". Commit ebdd557 (2026-10-05) is titled "Fix rel-stack task descriptions to match 91-day window". The val→test gap is 92 days, which only works for a horizon of about 3 months. | 91 days is the strong candidate. Closed by run 1.3a: the manifest SQL at 91 days reproduces every shipped label and a 730-day control does not (ADR-0001, accepted on the E-P side; E-A to confirm). |
| Row counts and columns | Kit `HYPOTHESIS.MD`: users 1,632,410; votes 320,102; posts with Score, AcceptedAnswerId, ViewCount; users with Reputation, Views… | `schema.svg`: users ~334K, votes ~2M; 50 columns in total, and none of Score, AcceptedAnswerId, ViewCount, Reputation, LastAccessDate, BountyAmount | Treat `HYPOTHESIS.MD` as unreliable for rel-stack. Step 1.1 records exact numbers. |
| Leakage worries (playbook 03) | audit AcceptedAnswerId, Score, current-state fields | Those columns are absent in this snapshot | One less risk once 1.1 confirms. Profile text fields still need a policy in layer 5. |
| Size | paper: 4,247,264 rows, 52 columns | ~5.4 M rows, 50 columns | Only our measured numbers are used. |

## 10. What run 1.3a established (pointer, not a copy)
The snapshot runs to 2023-09-03 and is cut at 2021-01-01 for all downstream work (S2). Primary keys are creation ranks (K1). The Community account is `Id 0` and sits in the task population (K3). No source foreign key is orphaned, and the cutoff leaves 96 dangling references (K4, K5). Events precede accounts (T5). Vote times are dates only (T2). The 91-day label is reproduced exactly (L2). All of this, with evidence and rules, is in `constraints.md`.
