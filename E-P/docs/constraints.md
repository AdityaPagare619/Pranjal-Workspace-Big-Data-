# Constraints register

Everything we know that limits or shapes the work, with its evidence and the rule it implies. This is a living document: when a run or a decision changes a row, the row changes here and nowhere else (the PRs record how we got there). Layer 3 turns the rows marked **rule** into `configs/quality_rules.yaml`.

**Evidence** names the run and check or file. Runs: 1.1b, 1.2a, and 1.3a (`phases/…/step_1_3_stage_and_integrity/runs/run_1_3a/`, code `cfbd877`). **Class:** [E-P] our measured result · [UP] upstream code (read 2026-12-11) · [PUB] published · [DOC] a document, not yet checked by us · [HYP] hypothesis. **Decides:** E-P = route-local; JOINT = needs Aditya.

## 1 · Source and snapshot
| ID | Constraint | Evidence | Rule / consequence | Decides |
|---|---|---|---|---|
| S1 | One pinned commit `21d7284d`. All 7 tables, train, val and both manifests were downloaded and their SHA-256 verified by us. | 1.1b SRC-02 · 1.3a SRC-06 (11/11) | Never read `main`. Landing is re-done and re-hashed every session (about 31 s). | E-P |
| S2 | The files hold data **up to 2023-09-03** (the last time in all 7 tables). 19.7–25.6% of every table is dated after the test cutoff 2021-01-01 (users 23.5%). | 1.3a `source_keys.csv`, `rows_per_year.csv`; EXP-after | Downstream code reads only the staged snapshot (rows ≤ 2021-01-01). Raw files are read only by staging and by source-level audits. A loader that skips the cutoff leaks about two years of the future. | E-P rule; JOINT as a shared fact |
| S3 | `test.parquet` physically contains the labels. | 1.1b F6 | Never landed. Only `OwnerUserId` and `timestamp` are read, remotely. The staged test file has exactly two columns. | E-P |
| S4 | The staged total is 4,247,264 rows, equal to the row count the RelBench paper reports. | 1.3a EXP-staged-total [PUB] | Our cutoff reproduces the benchmark's own database. | E-P |
| S5 | Licence CC BY-SA 4.0 (older posts 2.5/3.0). Metric `roc_auc`. Site: Cross Validated. | 1.1b STATS | Attribution travels with any published data or text. | E-P |
| S6 | Upstream code was read from `main`, not from the version that built our files. | PR-002 §3 | Every upstream statement is a prediction that the data confirms or refutes. None has been refuted so far (seed rule, key renumbering, the cutoff, the Id -1 filter, the overlap definition, the label SQL). | E-P |

## 2 · Keys and structure
| ID | Constraint | Evidence | Rule / consequence | Decides |
|---|---|---|---|---|
| K1 | In all 7 tables the primary key is non-null, unique, equal to the 0-based row position, and in time order. After staging the ids are exactly 0..n-1. | 1.3a KEY-01…04, STG-01 | `Id` is a creation rank. For a user it is exact account order: a tenure signal, valid only for an entity that exists at the seed. EP-RAW and E-A's node inputs must treat the raw `Id` the same way. | JOINT (representation of `Id`) |
| K2 | No user has `Id -1`, so the task SQL filter `u.id != -1` removes nobody. | 1.3a COM-02 | The filter is a no-op. | E-P |
| K3 | The **Community** system account is `Id 0`, the first account (2010-07-19 06:55:26.860). It owns 396 staged posts and 0 comments, and is inside the task population: 40 train rows (39 positive), 1 val, 1 test. | 1.3a `special_users.csv`; EXP-community | An always-active pseudo-user, 42 of 1.45 M rows. **rule:** keep the rows (they are the contract), flag them, report metrics with and without. | JOINT (population) |
| K4 | No orphan foreign keys in the source, for all 11. A NULL foreign key means "parent absent". | 1.3a FK-01 (11/11) | LEFT JOIN, never `NOT IN`. A NULL key is a fact, not an error. | E-P |
| K5 | The cutoff creates 96 dangling references: `comments.PostId` 5, `posts.OwnerUserId` 27, `votes.PostId` 64 (the child is dated before the cutoff, the parent after). | 1.3a `fk_integrity.csv`; FK-04 | RelBench's loader nulls these; we keep them (read-only). Feature joins are LEFT JOINs on a unique parent key, so they behave as "no parent". | JOINT (representation) |
| K6 | Every parent key is unique, so a join along a foreign key cannot multiply child rows. | 1.3a FK-02/03, FAN-01 | Still aggregate each child table separately before joining to the task grain. | E-P |
| K7 | Fan-out has very heavy tails. Single users hold 40,851 comments (6.7% of all attributable comments; p99 is 102) and 69,917 postHistory rows (6.4%; p99 107). Top posts owner 4,672 (p99 38). | 1.3a `fanout.csv`, fig_02 | Aggregates are dominated by a few power users: use log or rank transforms. E-A's neighbour sampling needs caps. | E-P; shared fact |
| K8 | Coverage of staged accounts (255,360): 33.0% have a post, 20.8% a comment, 55.5% a badge, 33.3% a postHistory row, 1.0% an attributable vote. The test population (88,137) is 34.5% of them. | 1.3a `fanout.csv`, `test_population.csv` | Most accounts never act. User-level features are sparse by nature. | E-P |
| K9 | Code values observed (meanings from Stack Exchange documentation, [DOC]): PostTypeId 1–7; VoteTypeId 1,2,3,4,6,7,8,9,10,11,12,15,16 (no 5); badges Class 1–3; LinkTypeId 1 and 3; PostHistoryTypeId 29 values. | 1.3a `code_values.csv` | Features use observed codes only. | E-P |

## 3 · Time
| ID | Constraint | Evidence | Rule / consequence | Decides |
|---|---|---|---|---|
| T1 | All times are naive TIMESTAMP_NS (no zone), with no sub-microsecond part. The DuckDB session is UTC. | 1.1b, 1.3a `sub_microsecond_times` = 0 | Keep as stored. Never convert to a zone. Stack Exchange dumps are UTC [DOC] (ADR-0003). | JOINT (time) |
| T2 | **Vote times are dates only**: all 1,673,836 votes are stamped at midnight. | 1.3a VOT-02 | Votes have day resolution. A vote on a post's own day always looks "earlier" than the post (28.7% of votes, largest gap 0 days): an artefact, not a defect. Use day-level logic for votes. | E-P |
| T3 | Population: events `<=` seed. Features: events strictly `<` seed. Label: events in `(seed, seed + 91 days]`. Staging keeps rows `<= 2021-01-01`, which includes 364 votes dated 2021-01-01 (midnight). | manifest SQL [UP]; 1.3a | The three comparisons are different on purpose. Votes on the seed day count for the population but never for features. | JOINT |
| T4 | Seeds are `val − k × 91 d`, k = 1…46 (2009-04-16 … 2020-07-02), then val 2020-10-01, then test 2021-01-01 (92 days after val). k = 47 would be before the data start. | 1.3a LBL-01 | Windows of the last train seeds end before the cutoff, so every train and val label is computable from staged data. | JOINT |
| T5 | **Events precede accounts.** The first account is dated 2010-07-19, but posts, comments and votes start 2009-02-02 (17.5 months earlier). Posts dated before their owner's account: 2,730 (0.67%, 2,583 users, up to 3,914 days = 10.7 years); postHistory 5,159 (up to 2,633 d); comments 219; votes with a voter 26; badges 10. | 1.3a `fk_integrity.csv` (raw) | This is the mechanism of relbench#402 (cause confirmed, origin of the content still [HYP]: migration or merged accounts). **rule:** an attribute of an entity is usable at seed t only if the entity existed at t; otherwise NULL plus a flag. | JOINT (time) |
| T6 | #402 task rows: train 1,613 (306 users, up to 3,113 days before the account), val 13 (13 users, up to 61 days), test 0 by construction. | 1.3a `task_before_account.csv`; EXP-402 | Account age at the seed is negative on 1,626 rows. | JOINT |
| T7 | The site's activity peaked in 2017 (posts 42,257; users created 44,401). In 2020 posts are at 94% of the peak and new accounts at 78%. | 1.3a `rows_per_year.csv` | The population keeps growing while yearly activity is flat, so prevalence falls (see L6). | E-P |

## 4 · Task and label
| ID | Constraint | Evidence | Rule / consequence | Decides |
|---|---|---|---|---|
| L1 | One task row is `(OwnerUserId, timestamp)`: unique, no nulls, every user exists in staged users. Train 1,360,850 · val 85,838 · test 88,137. 83,531 distinct train users, 16.3 rows each. | 1.2a, 1.3a TSK-10 | Grain of every feature table. Rows of one user are correlated: resample users, split by time. | JOINT |
| L2 | **The horizon is 91 days, proven.** The manifest SQL, run verbatim on staged data, reproduces all 1,446,688 train and val rows and labels exactly (0 differences). The same SQL at 730 days differs on 9.1% of rows, every one a 0→1 flip. | 1.3a LBL-02, LBL-04 | ADR-0001 can be accepted on the E-P side. "2 years" in the contract, the E-P and E-A specs and the README is stale text. | JOINT |
| L3 | The label counts posts, comments and votes **with a voter**. Only vote type 8 (bounty start) carries a voter: 5,182 staged votes (0.39%). Type 5 (favourite) does not exist in this snapshot. | 1.3a EXP-voter, `votes_by_type.csv` | Engagement is, in practice, posts plus comments. Edits (postHistory), badges and links are active behaviour that the label ignores. | E-P |
| L4 | The manifest counts `count(distinct a.id)` over a union of tables whose ids all start at 0, so ids collide across tables. | manifest SQL [UP] | That column undercounts engagement. The label only tests `>= 1`, so it is unaffected. **Never a feature.** Our counts are per source table. | E-P |
| L5 | The test population is regenerated from keys only and equals the staged test keys exactly (88,137). No test label window is computed. | 1.3a LBL-05 | The population rule is understood for all three splits. | JOINT |
| L6 | Positives: train 68,020 (4.998%), val 2,411 (2.809%), 70,431 together. Per-seed prevalence falls from 34.4% (2010-10-14, 517 users) to 3.03% (2020-07-02). | 1.2a, 1.3a EXP-positives | AUPRC is mandatory (its baseline is the prevalence). Calibrate and choose thresholds on val. | JOINT |
| L7 | The population is cumulative: nobody leaves it between seeds, and every val user is in test. | 1.2a CLM-15, CLM-18 | Train, val and test share users. A model can memorise a user; validation must respect time. | E-P |

## 5 · Signal and features
| ID | Constraint | Evidence | Rule / consequence | Decides |
|---|---|---|---|---|
| G1 | `users` has no behavioural column. Upstream removed every current-state column (Score, Reputation, ViewCount, AcceptedAnswerId…) as time leakage. | 1.1b; `provenance/stack.py` [UP] | All signal is in the event tables and their timing. EP-RAW is weak by construction. | E-P |
| G2 | The first revisions in `postHistory` duplicate the post's creation: type 2 (initial body) has 333,893 rows, exactly the number of staged posts; type 3 (initial tags) 163,748, exactly the questions. | 1.3a `code_values.csv`, `posts_by_type.csv` | Exclude types 1–3 from activity counts, or every post is counted twice. Edits (4–6) and moderation (10–14, 24, 25) are separate signals. | E-P |
| G3 | Votes are 83.5% upvotes. The meaningful vote signal is votes **received** on a user's own posts (`votes.PostId` → `posts.OwnerUserId`), not votes cast. | 1.3a `votes_by_type.csv`, `fk_integrity.csv` | The 2-hop "feedback received" rung of the ablation. | E-P |
| G4 | Profile text (`DisplayName`, `Location`, `AboutMe`, …) is the snapshot from the dump date: it is from the future for every seed. | PR-001 [HYP] | Not staged. Any use is decided in layer 5. | JOINT |
| G5 | Text is 92.4% of the bytes. Staging v1 holds the 33 structural columns only. | 1.1b | Text joins staging as v2, through the same cutoff, when a feature needs it. | E-P |

## 6 · Evaluation
| ID | Constraint | Evidence | Rule / consequence | Decides |
|---|---|---|---|---|
| E1 | AUROC is the official metric. AUPRC, calibration and a paired bootstrap by user are mandatory. Accuracy is banned. | paper [PUB]; L6 | Confidence intervals resample users. | JOINT |
| E2 | Val and test have one seed and about 2,400 positives each: roughly ±0.8–1.2 AUROC points per model. Val is looked at repeatedly, so adaptive overfitting is a risk. | 1.2a | A budget of val evaluations, logged. | E-P |

## 7 · Environment and process
| ID | Constraint | Evidence | Rule / consequence | Decides |
|---|---|---|---|---|
| P1 | Colab: 2 CPUs, 12.7 GB RAM, 107.6 GB disk. DuckDB limit 7.4 GiB. Peak process memory 859 MB. The whole of layer 2 runs in 2 min 54 s; staged data is 34 MB. | 1.3a manifest | Compute is not the constraint on this dataset. Tuning in layer 6 may need Kaggle. | E-P |
| P2 | Pinned `duckdb==1.3.2`, `huggingface_hub==1.33.0`. Integer `SUM` is HUGEINT: counts are cast in SQL and CSVs are written by DuckDB. | ENV-01…04 | ADR-0002. | E-P |
| P3 | Staging `v1` on Drive is immutable and identified by content md5. The md5s are recorded in git (`configs/expectations.yaml`). A change is a new version. | STO-01/02 | ADR-0004. | E-P |
| P4 | The laptop authors and reviews. Nothing heavy runs there. The token lives only in Colab Secrets. | RULES R17, R18 | — | E-P |
| P5 | Predictions are written before a run. Three were wrong (data end date, vote voter types, Community in the population) and each became a finding. | 1.3a, piece 2 | A violated prediction is information, never smoothed over. | E-P |

## 8 · What E-A should receive (shared facts, not artefacts)
S2 (apply the cutoff), L2 (91 days, contract wording), K1 and T5/T6 (`Id` is a creation rank; accounts later than their content), K3 (Community in the population), K5 (96 dangling references), K7 (heavy fan-out tails), L3 and T2 (voter only on bounty starts; vote dates only), E1 (metrics). The decisions behind them are in `ep_objectives_positioning_v1.md` §9 and ADR-0001.
