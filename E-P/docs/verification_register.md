# Verification register — Phase 1

Every row is a statement we must not assume. Status: OPEN → VERIFIED (data agrees), FINDING (data disagrees or reveals something; describe it), or DEFERRED (with a reason).
"Check IDs" point to the rows of `checks.csv` that each notebook writes.

## Source
| ID | What we verify | Why it matters later | Claimed by | Step · check IDs | Status |
|---|---|---|---|---|---|
| V01 | Commit `21d7284d…` exists and is what every read uses | E-A must read the same bytes; reproducibility | our clone | 1.1 · SRC-01 | VERIFIED (run 1.1b) |
| V02 | The 10 parquet files we use match the recorded size and SHA-256 | Immutable snapshot (shared contract §2.2, gate G0) | LFS pointers | 1.1 · SRC-02 | VERIFIED 10/10 (run 1.1b) |
| V03 | Both manifest.yaml files match the recorded SHA-256 | The schema/task text we discuss is the one on HF | local clone | 1.1 · SRC-03 | VERIFIED (run 1.1b) after fixing our CRLF hashing error (FINDING, PR-001 §9) |
| V04 | Licence, source site and official metric of the task | G0 needs licence; docs only say AUROC is "expected" | dataset README, docs; E-A spec expects CC-BY-SA 4.0 | 1.1 · STATS outputs + paper | VERIFIED: licence CC BY-SA 4.0 (older 2.5/3.0); metric `roc_auc`; site = Cross Validated (RelBench paper: "we use the stats-exchange site") |

## Schema
| ID | What we verify | Why it matters later | Claimed by | Step · check IDs | Status |
|---|---|---|---|---|---|
| V05 | 7 tables with exactly the manifest names | ERD and every SQL file | manifest.yaml | 1.1 · SCH-00 | VERIFIED |
| V06 | Declared PK, FK and time columns exist in each parquet | Key checks and time rules depend on them | manifest.yaml | 1.1 · SCH-01..03 | VERIFIED 25/25 |
| V07 | 50 columns; names per table as in schema.svg | Data dictionary, ERD | schema.svg, HF catalogue | 1.1 · CLM-04, CLM-05 | VERIFIED |
| V08 | Exact row counts per table | Every later count reconciles to these | schema.svg (rounded), HYPOTHESIS.MD | 1.1 · CLM-01..03 | VERIFIED: 5,399,818 total; schema.svg labels fit. FINDING: HYPOTHESIS.MD wrong 7/7 |
| V09 | Column types; timestamp type and whether a timezone is stored | The strict `<` cutoff needs one declared clock (test T-05) | — | 1.1 · column_inventory | VERIFIED. FINDING: all times TIMESTAMP_NS without timezone (F7); `users.AccountId` is DOUBLE (A1) |
| V10 | Null counts per column (footer statistics first, then a real scan) | First missingness picture; FK null rates | — | 1.1 footer, 1.3 scan | VERIFIED (run 1.3a, NUL-01 x7): a full scan reproduces the footer null count of all 33 staged columns. Text columns not scanned (not staged). |

## Keys and relationships
| ID | What we verify | Why it matters later | Claimed by | Step | Status |
|---|---|---|---|---|---|
| V11 | Each PK `Id` is non-null and unique (7 tables) | Grain; joins can't silently multiply rows | manifest.yaml | 1.3 | VERIFIED for all 7 tables (step 1.3 piece 2, STG-01: distinct count = rows on the full source; a NULL key would fail it) |
| V12 | Each of the 11 FKs: null %, orphan %, children per parent (min, median, p95, p99, max) | Join safety; fan-out control in feature SQL (layer 5) | manifest.yaml | 1.3 | VERIFIED (run 1.3a, FK-01…04, FAN-01): 0 orphans in the source for all 11 FKs; 96 dangling references appear only after the cutoff; fan-out in `fanout.csv` (heavy tails, constraints K7). |
| V13 | User Id -1 exists; how many rows reference it; are Ids original Stack Exchange Ids or re-indexed 0..N-1 | The task SQL excludes -1; if Ids were re-indexed that filter does nothing | task SQL | 1.3 | VERIFIED (run 1.3a, KEY-02/03, COM-02): no user -1; ids are 0-based row positions in time order. FINDING: the Community account is Id 0 and is in the task population (42 rows, constraints K3). |
| V14 | `votes.UserId` is filled only for some VoteTypeIds | Changes what "a user's votes" means for features | Stack Exchange dump docs | 1.3 | FINDING (run 1.3a, EXP-voter): only vote type 8 (bounty start) carries a voter, 5,182 staged votes (0.39%); type 5 does not exist in this snapshot. |
| V15 | Observed values of PostTypeId, VoteTypeId, Class, LinkTypeId, PostHistoryTypeId | Feature definitions use these codes | Stack Exchange dump docs | 1.3 | VERIFIED (run 1.3a, `code_values.csv`): observed values listed; meanings are from the Stack Exchange documentation, not checked by us. |
| V16 | `posts.ParentId` is set only for answers (PostTypeId 2) | Question/answer features and the R2 self-join | Stack Exchange dump docs | 1.3 | VERIFIED (run 1.3a, POS-01): only answers (PostTypeId 2) have a parent post; all 167,355 do. |

## Time
| ID | What we verify | Why it matters later | Claimed by | Step | Status |
|---|---|---|---|---|---|
| V17 | Min/max and nulls of every time column; data reaches at least 2021-04-02 | The test label window must be covered; train seeds need history | manifest dates | 1.3 | VERIFIED (run 1.3a, `source_keys.csv`): every table ends 2023-09-03, so the test label window is covered; first times: accounts and badges 2010-07-19, links 2010-07-21, the rest 2009-02-02. |
| V18 | Events dated before their author's `users.CreationDate` | Size of relbench#402; tenure features later | — | 1.3 / 1.4 | VERIFIED, FINDING (run 1.3a, `fk_integrity.csv`): events precede their author's account: posts 2,730 (up to 3,914 days), postHistory 5,159, comments 219, votes 26, badges 10. Origin of the content [HYP]. |
| V27 | `votes.CreationDate` holds dates only (time 00:00:00) | A vote stamped exactly at a midnight seed happened on or after it: strict `<` excludes it, the population filter (≤) counts it | footer compression 0.034 bytes/row | 1.3 | VERIFIED (run 1.3a, VOT-02): all 1,673,836 votes are stamped at midnight (dates only). |
| V28 | A null FK means "parent absent" (references to missing parents were nulled), so orphans are 0 | Decides how null FKs are treated in features and the quality report | footer null counts; my reading of RelBench's loader | 1.3 | VERIFIED (run 1.3a, FK-01 x11): 0 orphans in the source, so a NULL foreign key means 'parent absent'. |

## Task
| ID | What we verify | Why it matters later | Claimed by | Step | Status |
|---|---|---|---|---|---|
| V19 | Task files have `timestamp`, `OwnerUserId`, `contribution`; test has the label column or not (presence only) | Prediction export schema | task manifest | 1.1 · TSK-01 | VERIFIED (run 1.1b). FINDING: test.parquet contains `contribution` (F6); never read |
| V20 | Rows per split; distinct seed timestamps and their spacing | Population size; class-balance planning | — | 1.2 | VERIFIED (run 1.2a): 1,360,850 / 85,838 / 88,137 rows; 46 train seeds, all 91 days apart, 2009-04-16 → 2020-07-02 |
| V21 | `(OwnerUserId, timestamp)` is unique in each split | Grain of the future feature table (EP-ADR-003) | E-P docs | 1.2 | VERIFIED (run 1.2a, TSK-04): unique in every split |
| V22 | Every task `OwnerUserId` exists in `users` | Join safety for features | — | 1.2 | VERIFIED (run 1.2a, TSK-05): 0 orphans in every split |
| V23 | val seed = 2020-10-01, test seed = 2021-01-01, all train seeds earlier | Temporal split integrity | manifest.yaml | 1.2 | VERIFIED (run 1.2a, TSK-07) |
| V24 | Label rate in train and val (never test) | Metric support, imbalance choices | — | 1.2 | VERIFIED (run 1.2a, CLM-16): train 68,020 (4.998%), val 2,411 (2.809%), equal to the paper |
| V25 | The manifest SQL with 91 days reproduces the shipped train/val labels exactly | Closes the horizon question with data | task manifest | 1.4 | VERIFIED (run 1.3a, LBL-02, LBL-04): the manifest SQL at 91 days reproduces all 1,446,688 train and val rows and labels exactly; at 730 days 9.1% of rows differ (all 0 to 1). |
| V26 | Number of task rows affected by relbench#402 | Known limitation, stated with its size | manifest note | 1.4 | VERIFIED on task rows (run 1.2a): train 1,613 (0.119%), val 13, test 0 by construction; the cause is V18 (1.3) |
