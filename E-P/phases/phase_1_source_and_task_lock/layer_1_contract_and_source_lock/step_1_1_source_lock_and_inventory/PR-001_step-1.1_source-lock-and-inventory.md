# PR-001 · Step 1.1 — Source lock and inventory
> **Location note (2026-12-11):** this file moved into the step folder; the body below is unchanged. Paths in it use the old layout: `runs/step_1_1/` is now `runs/run_1_1b/`, `OUTPUTS/step_1/` is `runs/run_1_1a__audit_invalid/`, `reports/step_1_1/` is `figures/`. Full map: `docs/migration_2026-12-11.md`.

**Phase 1 · layers 1–2 · Owner:** Pranjal (E-P) · **Prepared by:** E-P companion · **Date:** 2026-12-10
**Evidence:** `runs/step_1_1/` (run 1.1b, 16:18–16:22 UTC, clean audit) · superseded run: `OUTPUTS/step_1/` (run 1.1a, audit invalid)
**Status:** APPROVED by Pranjal, 2026-12-10. Step 1.1 is DONE. Figures: `reports/step_1_1/`. The open items in §11 moved to `ep_objectives_positioning_v1.md` §9 (JOINT) and the console's Decisions tab.
Units: 1 MB = 1,048,576 bytes. "Footer" means the parquet file's own metadata block.

## Summary

Step 1.1 proved we read exactly the pinned bytes. It then measured the database from parquet footers, without downloading it: 7 tables, 50 columns, 5,399,818 rows, with exact types, null counts and byte sizes. The audit is clean (44/44 HARD), and the facts are byte-identical across two independent runs.

What the null counts already say about the relationships (parent side `||` = the FK column has no nulls, i.e. mandatory participation, pending the orphan check in 1.3; `|o` = nullable):

```mermaid
erDiagram
    users ||--o{ badges              : "UserId (0 null)"
    users |o--o{ posts               : "OwnerUserId (1.4% null)"
    users |o--o{ comments            : "UserId (1.6% null)"
    users |o--o{ votes               : "UserId (99.6% null)"
    users |o--o{ postHistory         : "UserId (6.2% null)"
    posts |o--o{ posts               : "ParentId (51.1% null, structural)"
    posts ||--o{ comments            : "PostId (0 null)"
    posts |o--o{ votes               : "PostId (8.6% null)"
    posts ||--o{ postHistory         : "PostId (0 null)"
    posts |o--o{ postLinks           : "PostId (19.7% null)"
    posts |o--o{ postLinks           : "RelatedPostId (2.2% null)"
    users |o--o{ task_user_engagement : "OwnerUserId (nulls: step 1.2)"
```

Files in this PR:

```diff
 E-P-conventional-benchmark/
 ├── configs/dataset.yaml                    ~ manifest hashes corrected (LF); verification_status: verified
 ├── notebooks/step_1_1_…ipynb               ~ manifest hashes corrected; check prints full values
+├── runs/step_1_1/                          + run 1.1b evidence (9 files)
 ├── docs/
+│   ├── pr/PR-001_…md                       + this document
+│   ├── data_dictionary_v0.csv              + 53 rows: all 50 columns + 3 task columns
 │   ├── database_understanding.md           ~ exact counts; optionality in the ERD
 │   ├── verification_register.md            ~ V01–V10, V19 statuses
 │   ├── companion_log.md                    ~ review entries
 │   └── pipeline.html                       ~ step status, findings
 └── OUTPUTS/step_1/                         = run 1.1a, kept as evidence (move proposed in §11)
```

## Evidence

- **Before (run 1.1a):** HARD 42 / CLAIM 25. The two `SRC-03` manifest-hash checks failed (expected `0268c2…` / `3d33e9…`, observed `154ff5…` / `d61c77…`). They were relabeled to CLAIM so the step would publish.
- **After (run 1.1b):** HARD 44/44 PASS, including `SRC-03` (854 bytes `154ff595…`, 1,661 bytes `d61c77e6…`). CLAIM 23: 16 PASS, 7 MISMATCH (all `CLM-02`, HYPOTHESIS.MD). Produced by the unmodified repo notebook.
- **Determinism:** all 7 facts files (`table_inventory`, `column_inventory`, `task_inventory`, `file_checks`, `kv_metadata`, both `stats_*`) are byte-identical between 1.1a and 1.1b.

```text
check    condition                                   result
SRC-01   pinned commit resolves to itself              1/1   PASS
SRC-02   parquet size + LFS SHA-256 (7 db + 3 task)   10/10  PASS
SRC-03   manifest bytes hash to recorded LF values     2/2   PASS
SRC-04   STATS bytes hash to recorded values           2/2   PASS
SCH-00   files in db/ == manifest tables               1/1   PASS
SCH-01   declared PK column exists                     7/7   PASS
SCH-02   declared time column exists                   7/7   PASS
SCH-03   FK column exists, target table declared      11/11  PASS
TSK-01   task files carry entity/time(/label) cols     3/3   PASS
CLM-01   row counts fit schema.svg labels              7/7   PASS
CLM-02   row counts equal HYPOTHESIS.MD                0/7   MISMATCH
CLM-03   total rows = 5,399,818 (HF catalogue)         1/1   PASS
CLM-04   total columns = 50                            1/1   PASS
CLM-05   column names equal schema.svg                 7/7   PASS
```

---

## 1. Source lock: what is pinned, and how it was proven

| Item | Value | How we know |
|---|---|---|
| Repository and commit | `stanford-star/relbench-v1` @ `21d7284df2a9621c71f21bc4a1a30b7e8effb8dd` | SRC-01 |
| Database files | 7 parquet in `rel-stack/db/`, 1,043,682,616 bytes | SRC-02: size + LFS SHA-256 from HF metadata, no download |
| Task files | `user-engagement` train / val / test | SRC-02 |
| Contract text | `manifest.yaml` (854 B), task `manifest.yaml` (1,661 B) | SRC-03: downloaded and hashed |
| Reference tables | `STATS/databases.parquet`, `STATS/tasks.parquet` | SRC-04: downloaded and hashed |
| Licence | CC BY-SA 4.0; older posts CC BY-SA 2.5/3.0 (per row in `ContentLicense`). RelBench's conversion and tasks: CDLA-Permissive-2.0 | STATS + repo LICENSE |
| Upstream source | https://archive.org/details/stackexchange (the whole dump; the site isn't named) | STATS |
| Data start | 2009-02-02 | STATS `start_timestamp` |
| Split dates | val 2020-10-01 · test 2021-01-01 | manifest + STATS |
| Official metric | `roc_auc` | STATS (V04) |
| Horizon parameter | `timedelta: 91 days` | manifest + STATS |
| Writer | `parquet-cpp-arrow version 22.0.0` for all 7 db files | footers |
| Environment | Python 3.13.18 · DuckDB 1.3.2 · huggingface_hub 1.33.0 · pandas 2.2.3 · PyYAML 6.0.4 · Colab Linux 6.6 · authenticated | `_SUCCESS.json` |
| Runtime | 1.1a 3 min 41 s · 1.1b 4 min 20 s | `_SUCCESS.json` |

Why "proven without downloading" holds: Hugging Face stores LFS files by their SHA-256, and a commit pins which hash each path points to. SRC-02 compared those hashes with the ones in our LFS pointers. Reading the same paths at the same commit therefore returns the same bytes, even through remote range reads.

## 2. Inventory

| Table | Rows | Columns | Row groups | File size | Declared PK | Declared FKs | Time column |
|---|---|---|---|---|---|---|---|
| users | 333,784 | 7 | 2 | 19.5 MB | Id | — | CreationDate |
| posts | 415,913 | 10 | 1 | 296.7 MB | Id | OwnerUserId→users, ParentId→posts | CreationDate |
| comments | 794,597 | 7 | 1 | 121.3 MB | Id | UserId→users, PostId→posts | CreationDate |
| votes | 1,673,836 | 5 | 2 | 13.0 MB | Id | PostId→posts, UserId→users | CreationDate |
| badges | 590,833 | 6 | 1 | 9.1 MB | Id | UserId→users | Date |
| postLinks | 103,969 | 5 | 1 | 2.2 MB | Id | PostId→posts, RelatedPostId→posts | CreationDate |
| postHistory | 1,486,886 | 10 | 2 | 533.6 MB | Id | PostId→posts, UserId→users | CreationDate |
| **total** | **5,399,818** | **50** | **10** | **995.3 MB** | 7 | 11 | 7 |

Task `user-engagement`: train 1,360,850 rows (3.3 MB) · val 85,838 (0.5 MB) · test 88,137 (0.5 MB). Columns in all three: `timestamp` TIMESTAMP_NS · `OwnerUserId` BIGINT · `contribution` INTEGER.

Column types: every Id and FK is BIGINT; the 5 code columns are BIGINT; the 7 time columns are TIMESTAMP_NS (no timezone); `users.AccountId` is DOUBLE; `badges.TagBased` is BOOLEAN; the rest are VARCHAR. The full per-column record is in `docs/data_dictionary_v0.csv`.

---

## 3. The schema as a relational model

### 3.1 Formal schema
`*` = primary key column; `→` = foreign key.

```text
users        (Id*, CreationDate, AccountId, DisplayName, Location, WebsiteUrl, AboutMe)
posts        (Id*, OwnerUserId→users, ParentId→posts, CreationDate, PostTypeId,
              OwnerDisplayName, Title, Tags, ContentLicense, Body)
comments     (Id*, PostId→posts, UserId→users, CreationDate, ContentLicense, UserDisplayName, Text)
votes        (Id*, PostId→posts, UserId→users, CreationDate, VoteTypeId)
badges       (Id*, UserId→users, Date, Class, Name, TagBased)
postLinks    (Id*, PostId→posts, RelatedPostId→posts, CreationDate, LinkTypeId)
postHistory  (Id*, PostId→posts, UserId→users, CreationDate, PostHistoryTypeId,
              UserDisplayName, ContentLicense, RevisionGUID, Text, Comment)
task_user_engagement (OwnerUserId→users*, timestamp*, contribution)   -- composite key, to verify (V21)
```

**Nothing enforces these keys.** Parquet has no PK or FK constraints. The files carry only `pandas` and `ARROW:schema` metadata, and RelBench declares keys only in `manifest.yaml`. So every key and every relationship above is a claim we must check with queries; no engine has checked it for us.

### 3.2 What kind of table each one is
| Table | Relational role | Grain: one row is… | Why the role matters |
|---|---|---|---|
| users | Strong entity (no FK of its own) | one site account | The "who" dimension. Its descriptive columns are current-state only. |
| posts | Entity and event; supertype of question / answer / other (single-table inheritance) | one post | `PostTypeId` decides which columns apply, which explains the structural nulls. |
| comments | Associative event between users and posts | one comment | One of three user↔post many-to-many relationships. |
| votes | Associative event between users and posts, mostly anonymous | one vote | Its link to users exists for only 0.4% of rows. |
| postHistory | Audit / version-history table between users and posts | one revision row or post event | The only place post text is versioned over time. |
| badges | User event | one badge award | A user-only event stream (no post). |
| postLinks | Recursive associative entity (posts × posts) with attributes | one link between two posts | Two FKs to the same table, so `posts` must be joined twice under aliases. |
| task_user_engagement | Prediction-example relation | one (user, seed time) | The grain of every future feature table. |

### 3.3 Keys
- **Surrogate primary keys.** All 7 tables use a single-column integer `Id` that carries no business meaning. The footers show 0 nulls in every `Id` column. Uniqueness is not proven yet: footers hold no distinct counts, so step 1.3 checks it by scanning.
- **Candidate natural keys.** `users.AccountId` is the network-wide account and should be unique per site user. It is stored as DOUBLE (an integer column with nulls became float in pandas) and has 16 nulls; uniqueness and integrality are checked in 1.3. `postHistory.RevisionGUID` groups the rows written by one revision, so it is expected **not** to be unique.
- **Composite key.** Task rows are identified by `(OwnerUserId, timestamp)`, never by the user alone (V21, step 1.2).
- **Role names.** `users.Id` plays six roles: author (`posts.OwnerUserId`), commenter (`comments.UserId`), voter (`votes.UserId`), editor (`postHistory.UserId`), badge recipient (`badges.UserId`) and prediction subject (`task.OwnerUserId`). Features must name the role ("comments written", "posts authored"), not just "activity".
- **Naming trap.** `task.OwnerUserId` joins `users.Id`. It shares a name with `posts.OwnerUserId`, but it is a different relationship.
- **Open question.** Are the Ids the original Stack Exchange Ids or re-indexed 0..N−1? That decides whether the task SQL's `u.id != -1` (the Community account) filters anything (V13, step 1.3).

### 3.4 Relationships: participation and cardinality
Participation is mandatory when the child's FK has no nulls (every child points somewhere); it is optional otherwise. Here "mandatory" is observed, not declared.

| # | FK → parent | Null FKs | Participation | Expected cardinality | Reading |
|---|---|---|---|---|---|
| R1 | posts.OwnerUserId → users | 6,014 (1.446%) | optional | 1 user : N posts | null = author absent |
| R2 | posts.ParentId → posts | 212,669 (51.133%) | optional, structural | 1 question : N answers | recursive; depth 1 expected |
| R3 | comments.PostId → posts | 0 | mandatory | 1 post : N comments | |
| R4 | comments.UserId → users | 12,775 (1.608%) | optional | 1 user : N comments | matches the display-name fallback (A9) |
| R5 | votes.PostId → posts | 144,022 (8.604%) | optional | 1 post : N votes | voted post absent (V28) |
| R6 | votes.UserId → users | 1,667,079 (99.596%) | optional, anonymised | 1 user : N votes | only 6,757 votes carry a user |
| R7 | badges.UserId → users | 0 | mandatory | 1 user : N badges | |
| R8 | postLinks.PostId → posts | 20,524 (19.740%) | optional | 1 post : N outgoing links | source post absent |
| R9 | postLinks.RelatedPostId → posts | 2,314 (2.226%) | optional | 1 post : N incoming links | |
| R10 | postHistory.PostId → posts | 0 | mandatory | 1 post : N history rows | |
| R11 | postHistory.UserId → users | 92,119 (6.195%) | optional | 1 user : N history rows | many nameless rows (A10) |

**Many-to-many.** users↔posts is many-to-many, realised three times with different meanings: comments, votes and postHistory. posts↔posts is many-to-many through postLinks.

**Fan-out preview.** Average children per parent: 1.25 posts per user, 1.91 comments per post, 4.02 votes per post, 3.58 history rows per post, 1.77 badges per user, 2.38 comments per user. Joining users → posts → comments → votes before aggregating multiplies rows: on the order of 10× per user from these averages alone, and far more for heavy users. Averages hide the tails; step 1.3 measures p95, p99 and max. This is why layer 5 aggregates each child table separately before joining.

### 3.5 Attribute classes (the basis of the layer-5 feature policy)
| Class | Columns | Rule we'll apply |
|---|---|---|
| Identifiers | 7 `Id`, 11 FKs, `AccountId`, `RevisionGUID` | Join and trace only; never features (also because 97.39% of test users appear in train, see §7). |
| Discriminators / codes | PostTypeId, VoteTypeId, LinkTypeId, PostHistoryTypeId, badges.Class | Categorical; meanings verified from observed values in 1.3. |
| Event times | the 7 time columns | Event time is our declared proxy for availability; strict `< seed`. |
| Current-state attributes | users.DisplayName, Location, WebsiteUrl, AboutMe; posts.Title, Tags, Body (latest version) | They can reflect edits made after a seed (look-ahead risk). Use only as a labelled snapshot proxy, or exclude. |
| Denormalised copies | posts.OwnerDisplayName, comments.UserDisplayName, postHistory.UserDisplayName | Redundant names kept for deleted users; never join keys. |
| Free text | Body, comments.Text, postHistory.Text, AboutMe, Title, Comment | Out of the first feature set; text policy is a layer-5 decision. |
| Provenance | ContentLicense (3 tables) | Licence and attribution only. |
| Boolean | badges.TagBased | Categorical. |

**There is no behavioural numeric column.** Score, ViewCount, Reputation and AcceptedAnswerId are absent from this snapshot. Every signal must come from counts, timing, types and relationships, which is exactly what SQL aggregation (EP-OWN) and graph learning (E-A) do. The raw `users` table offers only account age and profile-field presence or length, so EP-RAW will be weak by construction. That fits the published summary's 63.39 AUROC for raw-target LightGBM (published context, not our result).

### 3.6 Normalisation observations
- **Single-table inheritance in posts.** Questions, answers and other post types share one table, so attributes that don't apply to a subtype are structurally null (Title/Tags for answers, ParentId for questions). Rule: compute null rates and aggregates per `PostTypeId`.
- **`Tags` is not atomic** (a first-normal-form violation): one string holds several tags. It must be split before any tag analysis; step 1.3 checks the delimiter format.
- **Denormalised display names** are deliberate redundancy that keeps a name after an account is deleted.
- **`postHistory` is the version history.** It is the only source for "what did this post look like at time t".

---

## 4. Nulls, column by column

### 4.1 Six kinds of null in this database
| Kind | Meaning | Here | Later treatment |
|---|---|---|---|
| Structural (not applicable) | The attribute doesn't exist for this subtype | posts.ParentId for questions; Title/Tags for answers | Never impute; filter by subtype |
| Not provided | The user didn't fill it in | Location, WebsiteUrl, AboutMe | Missing indicator; never "zero" |
| Anonymised by design | The source hides it | votes.UserId | Row can't be attributed; not a data error |
| Parent absent (hypothesis) | A reference to a row not in the dump became null | votes.PostId, postLinks.PostId, *.UserId | A third FK category: neither matched nor orphan (V28) |
| Fallback populated | A copy stands in for the missing reference | comments: 12,782 display names vs 12,775 null UserId | Evidence for the deleted-user reading |
| Optional payload | The event simply has no text | postHistory.Comment 61.6%; Text 10.4% | Absent, not unknown |

### 4.2 The 22 columns with nulls
The other 28 columns have 0 nulls, including all 7 PKs and all 7 time columns. Counts are writer-reported footer statistics, complete for every row group of all 50 columns; step 1.3 re-counts them by scanning.

| Column | Nulls | % | Non-null | Reading |
|---|---|---|---|---|
| users.AccountId | 16 | 0.005 | 333,768 | rare missing network id |
| users.DisplayName | 23 | 0.007 | 333,761 | deleted or anonymised accounts? (A2) |
| users.Location | 247,326 | 74.098 | 86,458 | not provided |
| users.WebsiteUrl | 300,714 | 90.092 | 33,070 | not provided |
| users.AboutMe | 273,176 | 81.842 | 60,608 | not provided; current-state |
| posts.OwnerUserId | 6,014 | 1.446 | 409,899 | author absent |
| posts.ParentId | 212,669 | 51.133 | 203,244 | structural (questions) + absent parent |
| posts.OwnerDisplayName | 405,711 | 97.547 | 10,202 | copy present only in special cases (A8) |
| posts.Title | 206,192 | 49.576 | 209,721 | structural (non-questions) |
| posts.Tags | 206,192 | 49.576 | 209,721 | same count as Title: question-only (A6) |
| posts.Body | 536 | 0.129 | 415,377 | empty or removed body (A7) |
| comments.UserId | 12,775 | 1.608 | 781,822 | deleted commenter |
| comments.UserDisplayName | 781,815 | 98.391 | 12,782 | fallback copy (A9) |
| votes.UserId | 1,667,079 | 99.596 | 6,757 | anonymised (A3) |
| votes.PostId | 144,022 | 8.604 | 1,529,814 | voted post absent (A4) |
| postLinks.PostId | 20,524 | 19.740 | 83,445 | source post absent (A5) |
| postLinks.RelatedPostId | 2,314 | 2.226 | 101,655 | target post absent |
| postHistory.UserId | 92,119 | 6.195 | 1,394,767 | editor absent or system (A10) |
| postHistory.UserDisplayName | 1,457,683 | 98.036 | 29,203 | fallback copy |
| postHistory.ContentLicense | 154,467 | 10.389 | 1,332,419 | events without content (A11) |
| postHistory.Text | 154,966 | 10.422 | 1,331,920 | events without content |
| postHistory.Comment | 915,262 | 61.556 | 571,624 | no edit summary given |

### 4.3 Cross-column bounds (inclusion–exclusion on the counts above)
- posts: at least **2,948** posts have neither Title nor ParentId (206,192 + 212,669 − 415,913). These are non-question, non-answer posts, or answers whose question is absent.
- posts: at least **4,188** posts have both an `OwnerDisplayName` and an `OwnerUserId` (10,202 − 6,014), so the display name is not only a deleted-user fallback there.
- postHistory: at least **62,916** rows have neither a `UserId` nor a display name (92,119 − 29,203). These look like system or Community events, not deleted users.
- postLinks: at least **81,131** of 103,969 links (78.0%) have both ends.

### 4.4 Why SQL null semantics matter for every later query
- `COUNT(col)` skips nulls and `COUNT(*)` doesn't. Counting "votes by user" with `COUNT(UserId)` gives 6,757, not 1.67 million.
- An inner join on a nullable FK silently drops rows. `votes JOIN users ON votes.UserId = users.Id` keeps 6,757 rows, and the official label SQL does exactly this. That is why votes barely count as engagement.
- `x NOT IN (subquery)` returns nothing if the subquery yields a single NULL. The orphan checks in 1.3 therefore use `NOT EXISTS` / anti-joins.
- `NULL = NULL` is unknown, so a null FK is neither "matched" nor "orphan". We report three categories: matched, orphan, null.
- `AVG`, `MIN` and `MAX` ignore nulls. Text-length averages must state whether empty texts are included.

---

## 5. Anomalies and open questions
Each one is evidence + hypothesis + test. None is "fixed": Phase 1 is read-only.

| ID | Observation (evidence) | Hypothesis | Test (step) | If true |
|---|---|---|---|---|
| A1 | `users.AccountId` is DOUBLE, 16 nulls | integer id became float because of nulls | integrality + uniqueness (1.3) | treat as an id; cast carefully |
| A2 | 23 users without DisplayName | deleted or anonymised accounts | inspect those rows (1.3) | none for features |
| A3 | votes.UserId 99.6% null | public dumps hide voters except favourites and bounties | null rate by VoteTypeId (1.3, V14) | "engagement" ≈ posts + comments |
| A4 | votes.PostId 8.6% null | votes on posts absent from the dump | orphans = 0, nulls = absent parents (1.3, V28) | post-level vote features lose 8.6% |
| A5 | postLinks.PostId 19.7% null vs RelatedPostId 2.2% | source posts are removed more often (e.g. closed duplicates) | null rate by LinkTypeId (1.3) | concerns post-post-related, not our task |
| A6 | Title nulls = Tags nulls = 206,192; ≥2,948 posts with neither Title nor ParentId | Title/Tags exist exactly for questions | cross-tab with PostTypeId (1.3) | post features must be subtype-aware |
| A7 | posts.Body 536 null | empty or removed bodies | by PostTypeId (1.3) | minor |
| A8 | ≥4,188 posts have both OwnerDisplayName and OwnerUserId | name kept for other reasons (migrated posts?) | cross-tab (1.3) | never use the display name as identity |
| A9 | comments: 12,782 display names vs 12,775 null UserId (7 apart) | display name = fallback for a deleted commenter | cross-tab (1.3) | null commenter means "deleted", not "unknown" |
| A10 | ≥62,916 postHistory rows have no user and no name | system or Community events; or user -1 nulled | null rate by PostHistoryTypeId + existence of Id -1 (1.3, V13) | editor features exclude system events |
| A11 | postHistory Text null 154,966 vs ContentLicense null 154,467 (499 apart) | events with no content payload | by PostHistoryTypeId (1.3) | minor |
| A12 | votes.CreationDate 0.034 bytes/row (other time columns 5.9–9.8) | values are dates only (midnight) | share of non-midnight values (1.3, V27) | day-resolution vote timing; seed-day votes excluded by `<` |
| A13 | compression ratio of postHistory.CreationDate 0.75 and badges.Date 0.84 (others ≈ 1.00) | repeated exact timestamps: one revision writes several rows; badges are awarded in batches | duplicate (PostId, CreationDate) counts; RevisionGUID group sizes (1.3) | equal timestamps are not duplicates: never deduplicate on time |
| A14 | users has no `pandas` metadata key (the other 6 tables do) | written by a different code path upstream | none needed | provenance note only |
| A15 | `test.parquet` contains `contribution` | upstream ships the labels in the file | — | D3 enforced in code from step 1.2 |
| A16 | README and STATS describe "2 years"; `timedelta` is 91 days | the descriptions are stale text | reproduce train/val labels (1.4) | horizon ADR, shared with E-A |
| A17 | data starts 2009-02-02 | if the site is Cross Validated (launched 2010), older content was migrated or imported | min dates per table + top tags (1.3) | domain description only |

---

## 6. Physical layer: where the bytes are, and what compression tells us

| | Compressed size | Share |
|---|---|---|
| Text columns (VARCHAR) | 920.0 MB | 92.4% |
| postHistory.Text | 469.2 MB | 47.1% |
| posts.Body | 277.7 MB | 27.9% |
| comments.Text | 107.5 MB | 10.8% |
| postHistory.RevisionGUID | 35.6 MB | 3.6% |
| Keys, times, codes, booleans, AccountId | 75.3 MB | 7.6% |

- **Column projection is what saves reading.** Parquet is columnar, so a query reads only the columns it names. Phase 1 needs keys, times and codes: at most about 75 MB per full pass, not 995 MB.
- **Row-group pruning won't help much.** Each file has only 1–2 row groups, so DuckDB's min/max statistics can rarely skip anything; projection does the work.
- **Compression as a cheap profiler.** Few bytes per row means repetitive values or mostly nulls: votes.CreationDate 0.034, votes.UserId 0.027, badges.TagBased 0.013, badges.Name 1.1. A compressed/uncompressed ratio near 1.00 means high-entropy values, such as the precise timestamps in posts, comments, postLinks and users. That is where hypotheses A12 and A13 came from.

---

## 7. The task, as far as step 1.1 can see
- **Relation:** `(OwnerUserId, timestamp) → contribution`; 1,360,850 / 85,838 / 88,137 rows.
- **STATS:** `num_unique_entities` 88,137; 97.39% of test users also appear in train; `num_eval_timestamps` 1 (one seed each for val and test).
- **Population arithmetic.** The label SQL puts a user in the population at seed t only if they have at least one post, comment or attributable vote at or before t. Val holds 25.72% of all users and test 26.41%. If the test population follows that rule (checked in 1.4), the other 245,647 users (73.6%) had no such activity on or before 2021-01-01. They are inactive accounts, accounts created later, or the excluded Community account; step 1.3 gives the account-date range. Most accounts never participate, and the task scores only users who already have.
- **Train is 15.85× val.** That implies many train seeds; the exact list comes in 1.2.
- **Implication for evaluation.** With 97.39% overlap, test users were mostly seen at earlier train seeds. A model given user Ids could memorise them and look skilled, which is one more reason Ids are never features.
- **Implication for EP-RAW.** See §3.5: weak by construction. It also inherits the look-ahead risk of current-state profile fields (an AboutMe edited in 2019 would be visible at a 2012 seed). We will document that, because the benchmark-aligned baseline uses the raw table as it is.

## 8. Docs vs reality
| Claim | Source | Result |
|---|---|---|
| 7 tables with these names | manifest.yaml | ✓ |
| 50 columns | HF catalogue, schema.svg | ✓ |
| Column names per table | schema.svg | ✓ 7/7 |
| Rounded row counts | schema.svg | ✓ 7/7 |
| Exact row counts | kit HYPOTHESIS.MD | ✗ 0/7 (e.g. votes 320,102 vs 1,673,836) |
| 5,399,818 rows | HF catalogue (E-P_01 dossier) | ✓ |
| 4,247,264 rows / 52 columns | RelBench paper (E-P_01 dossier) | ✗ different snapshot |
| Score, AcceptedAnswerId, Reputation, ViewCount exist | HYPOTHESIS.MD, playbook 03 | ✗ absent |
| Horizon "2 years" | CONTRACT.md, E-P spec, E-A spec, README, STATS description | ✗ parameter is 91 days (closed in 1.4) |
| Metric AUROC "expected" | E-P and E-A docs | ✓ `roc_auc` |
| Licence CC-BY-SA 4.0 | E-A spec | ✓ (older posts 2.5/3.0) |

## 9. Process events and lessons
1. **My hashing error.** I hashed the manifests from the Windows checkout, where `core.autocrlf=true` had converted LF to CRLF (45 and 66 lines). Fixed with the LF hashes. Lesson: hash committed bytes, never a Windows working copy.
2. **The relabel in run 1.1a.** The failed HARD checks were relabeled to CLAIM so the step would publish. Run 1.1a stays as evidence marked "audit invalid"; run 1.1b is the clean one. Lesson: when an audit fails, we fix the cause and re-run; we don't relabel the check.
3. **Determinism.** Two runs 28 minutes apart produced byte-identical facts. That is first evidence for NFR-003 (reproducibility).
4. **Path format.** `hf://datasets/…@<commit>/…` works on DuckDB 1.3.2, so the HTTPS fallback isn't needed.

## 10. What step 1.1 cannot tell us
| Question | Why not yet | Step |
|---|---|---|
| Are the PKs unique? | footers hold no distinct counts | 1.3 |
| Are there FK orphans? | needs anti-joins | 1.3 |
| Distinct counts, min and max per column | not captured | 1.3 |
| Code values and their meanings | needs values | 1.3 |
| Original or re-indexed Ids; user -1 | needs values | 1.3 |
| Date-only votes; repeated timestamps | needs values | 1.3 |
| Does the data reach 2021-04-02? | needs max dates | 1.3 |
| Seeds, key uniqueness, train/val label rate | needs task rows | 1.2 |
| Horizon; size of relbench#402 | needs label reproduction | 1.4 |
| Test population follows the manifest rule? (membership only, no labels) | needs history + test keys | 1.4 |

## 11. Decisions requested
1. **Approve PR-001** → Step 1.1 becomes DONE and the facts become the baseline.
2. **ADR-0001:** pin `duckdb==1.3.2` and `huggingface_hub==1.33.0` in every E-P notebook; record Python and pandas versions without pinning them.
3. **D4:** remote column reads at the pinned commit for steps 1.2–1.4 (evidence: §6).
4. **Run 1.1a evidence:** move `OUTPUTS/step_1/` to `runs/step_1_1a__audit_invalid/` (kept, not deleted), now that you've standardised on `runs/`.
5. **E-A:** share the CRLF trap, the labels in `test.parquet`, votes 99.6% anonymous, `timedelta` 91 days, and "no behavioural numeric columns".

## 12. Next: step 1.2 preview (plan only, no code yet)
- **Reads (≈ 6 MB):** train and val, all 3 columns; test, `OwnerUserId` + `timestamp` only; `users.Id` for the FK check.
- **HARD checks:** the loaded test frame has no `contribution`; `(OwnerUserId, timestamp)` unique in each split; every task user exists in `users.Id`; val seed = 2020-10-01 and test seed = 2021-01-01; all train seeds before 2020-10-01; `contribution ∈ {0, 1}` (train/val).
- **Facts:** the seed list and its spacing; rows per seed; label rate per train seed and for val; user overlap between splits (recompute 97.39%); users entering the population seed by seed.
- **Closes with:** PR-002.

## Merge Danger
**Door:** two-way. Only docs, configs and additive run evidence changed; no data was modified, and any statement here can be revised by a later PR.

**Blast Radius:** foundation. Every later count reconciles to these numbers, so an error here would spread. Mitigation: a clean audit, plus byte-identical reproduction across two runs.
