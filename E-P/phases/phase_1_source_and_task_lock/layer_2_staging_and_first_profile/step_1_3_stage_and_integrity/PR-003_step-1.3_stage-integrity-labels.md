# PR-003 · Step 1.3 — Land, stage, publish, integrity, label reproduction
**Phase 1 · layer 2 · Owner:** Pranjal (E-P) · **Prepared by:** E-P companion · **Date:** 2026-12-11
**Evidence:** `runs/run_1_3a/` (2026-12-11 17:44:59 → 17:47:53 UTC; 199/199 HARD, 48/50 CLAIM) · run log `runs/RUN_LOG.md` (also pieces 1 and 2) · notebook `step_1_3_stage_and_integrity.ipynb` · code commit `cfbd877`
**Status:** PROPOSED, waiting for Pranjal's approval. This PR also folds in step 1.4 (label reproduction), which the run answered. The constraints this PR establishes are in `docs/constraints.md`.
Evidence classes: **[E-P]** our result · **[UP]** upstream code · **[PUB]** published · **[HYP]** hypothesis · **[LIM]** limitation.

## 1. Summary
- We hashed the real bytes of all 11 pinned files ourselves, built the staged snapshot, proved it equals the source projection, and published it to Drive as immutable `v1`. **[E-P]**
- The structure is sound: every key unique, ids equal creation rank in all 7 tables, no orphan foreign keys in the source, footer statistics confirmed by a full scan. **[E-P]**
- **The label is understood exactly.** The manifest SQL, run verbatim at 91 days, reproduces all 1,446,688 train and val rows and labels with zero differences. The same SQL at 730 days does not (9.1% of rows differ, all 0→1). The test population is reproduced exactly from keys. **[E-P]**
- Two CLAIMs mismatched, both our wrong expectations: only vote type 8 carries a voter (type 5 does not exist), and the Community account is inside the task population. Neither is a defect of the run. **[E-P]**
- The cutoff is not a detail: the source holds data to 2023-09-03 and about 21% of every table lies after 2021-01-01. **[E-P]**
- Cost: the whole layer runs in 2 min 54 s on a free Colab (2 CPUs); the staged data is 34 MB. **[E-P]**

## 2. Files in this PR
```
phases/phase_1_source_and_task_lock/layer_2_staging_and_first_profile/
├── LAYER_STUDY.md                                   the reasoning for the layer
└── step_1_3_stage_and_integrity/
    ├── step_1_3_stage_and_integrity.ipynb           the evidence notebook (one clean run)
    ├── runs/RUN_LOG.md                              pieces 1–2 and run 1.3a, with hashes and verdicts
    ├── runs/run_1_3a/                               16 files, every SHA-256 equal to the run's own manifest
    └── PR-003_step-1.3_stage-integrity-labels.md    this document
src/ep/{audit,store,integrity,labels,selftest}.py    the pipeline package (three unrun drafts deleted)
sql/{integrity,task}/*.sql                           13 SQL files, each with its column definitions
configs/expectations.yaml                            facts re-asserted by every run (12 groups, including the staging v1 md5s)
docs/constraints.md                                  NEW: every constraint known so far, with evidence and rule
docs/adr/0002…0004                                   NEW: version pins, time convention, staged snapshot
phases/…/GATE_G0.md                                  NEW: the Phase 1 gate pack
```

## 3. What each stage proved
| Stage | Checks | Result |
|---|---|---|
| Landing | SRC-06 ×11, EXP-landed | 11 of 11 files equal the pinned size and SHA-256; 1,047,713,200 bytes. 25.1 s download, 5.7 s hashing. |
| Instrument calibration | TST-01…11 | Each production SQL file finds exactly the defects planted in a tiny table (duplicate key, NULL key, inversion, nanosecond time, orphan, child before parent, flipped label, missing key, changed digest). |
| Staging | STG-01…09, D3-02, EXP-staged | Per table: key unique, kept + after + no-time = source rows, types equal, md5 over every row equal. 4,247,264 rows = the paper's count. Test file holds two columns. |
| Drive publish | STO-01/02 | `v1` copied, re-hashed and re-digested on Drive, MANIFEST.json written, read back identical. |
| Keys and time | KEY-01…04, TIM-01, EXP-rows/after | All 7 tables: PK unique, ids = row position = time order, staged ids exactly 0..n-1, no NULL times. |
| Footers | NUL-01 ×7 | A full scan reproduces the footer null count of all 33 staged columns. |
| Foreign keys | FK-01…04, FAN-01 | 11 FKs on both layers; no join multiplies rows; two independent queries agree on every matched count. |
| Codes, votes, posts, system user | EXP-voter, VOT-02, POS-01, COM-02, EXP-community | See §4 and §5. |
| Rows per year | YR-01/02 | A third independent path to the row counts, equal. |
| Labels | LBL-00…05, EXP-rows, EXP-positives, TSK-10, EXP-402 | See §4. |

## 4. Facts established [E-P]
**Time.** Every table ends on 2023-09-03. Accounts and badges start 2010-07-19, links 2010-07-21; posts, comments, postHistory and votes start 2009-02-02. All votes are stamped at midnight. No time has a sub-microsecond part. Rows after the cutoff: users 78,424 · posts 82,020 · comments 170,630 · votes 355,960 · badges 127,370 · postLinks 26,632 · postHistory 311,518.

**Keys.** `Id` is non-null, unique, equal to the 0-based row position and in time order in every table. There is no user −1. The Community account is `Id 0`: first account, 396 staged posts, 0 comments, 40 train rows (39 positive), 1 val, 1 test.

**Joins.** Raw orphans: 0 for all 11 FKs, so a NULL FK means "parent absent". The cutoff creates 96 dangling references (`comments.PostId` 5, `posts.OwnerUserId` 27, `votes.PostId` 64). Children dated before their parent (raw, rate of matched rows):

| FK | Children before parent | Rate | Parents affected | Largest gap |
|---|---|---|---|---|
| posts.OwnerUserId → users | 2,730 | 0.666% | 2,583 | 3,914 d |
| postHistory.UserId → users | 5,159 | 0.370% | 1,845 | 2,633 d |
| comments.UserId → users | 219 | 0.028% | 111 | 870 d |
| votes.UserId → users | 26 | 0.385% | 25 | 682 d |
| comments.PostId → posts | 180 | 0.023% | 71 | 2,014 d |
| posts.ParentId → posts | 31 | 0.015% | 25 | 954 d |
| badges.UserId → users | 10 | 0.002% | 10 | 746 d |
| votes.PostId → posts | 439,624 | 28.737% | 219,839 | **0 d** (midnight artefact) |

**Fan-out (staged).** Children per parent, p50 / p99 / max: `comments.UserId` 2 / 102 / 40,851 · `postHistory.UserId` 3 / 107 / 69,917 · `posts.OwnerUserId` 1 / 38 / 4,672 · `badges.UserId` 2 / 25 / 1,578 · `votes.PostId` 2 / 35 / 1,561 · `posts.ParentId` 1 / 5 / 151 · `postLinks.RelatedPostId` 1 / 30 / 392. One user holds 6.7% of all attributable comments; one holds 6.4% of postHistory.

**Codes.** Vote types present: 1, 2, 3, 4, 6, 7, 8, 9, 10, 11, 12, 15, 16 (no 5). Only type 8 has a voter: 5,182 of 1,317,876 staged votes (0.39%). Post types 1–7; only answers (167,355) have a parent. `postHistory` type 2 has 333,893 rows, exactly the staged posts; type 3 has 163,748, exactly the questions.

**Labels.** 47 seeds (46 train + val) regenerated from `val − k × 91 d` equal the shipped seeds. The manifest SQL at 91 days: 1,446,688 rows, 70,431 positives, 0 rows only in one side, 0 label differences, per seed. At 730 days on 4 seeds whose window fits the data: 125,182 rows, shipped positives 6,682 against 18,078 regenerated (×2.71), 11,396 differing rows, which equals regenerated minus shipped positives, so every difference is a 0→1 flip, as a longer window must produce. The population rule at 2021-01-01 gives 88,137 users, equal to the staged test keys, 0 differences.

**Task rows against accounts.** 0 orphans. Rows whose account is created after the seed: train 1,613 (306 users, up to 3,113 days), val 13 (13 users, up to 61 days), test 0.

## 5. Findings (new)
| ID | Finding | Status |
|---|---|---|
| F29 | `Id` is a creation rank in all 7 tables (row position = time order = 0..n−1 after staging). A tenure proxy, valid only for an entity that exists at the seed. | done |
| F30 | No orphans in the source; a NULL FK means "parent absent". The register's V28 is verified. | done |
| F31 | The cutoff leaves 96 dangling references. RelBench's loader nulls them; our staging keeps them. | done |
| F32 | Only bounty-start votes carry a voter; favourites do not exist in the snapshot; all vote times are midnight. Engagement is in practice posts + comments. | done |
| F33 | The Community system account (Id 0) is in the task population (42 rows; 39 of 40 train rows positive). The manifest's `id != -1` filter matches nobody. | open (JOINT) |
| F34 | Events precede accounts: 2,730 posts (up to 10.7 years), 5,159 postHistory rows, 219 comments before their author's account. This is the mechanism of #402 (F3, F19, F25). Why the content predates the accounts is still a hypothesis. | cause measured, origin [HYP] |
| F35 | The 91-day horizon is proven by exact reproduction and a failing 730-day control. | done (JOINT wording) |
| F36 | The test population is reproduced exactly from keys, with no test label window computed. | done |
| F37 | Fan-out has heavy tails; two users each hold about 6.5% of a large child table. | done |
| F38 | The first postHistory revisions duplicate post creation. | done |
| F39 | "Votes dated before their post" (28.7%) is a midnight artefact, not a defect. | done |
| F40 | Footer statistics are exact: a full scan reproduces all 33 null counts. | done |
| F41 | The whole of layer 2 runs in 2 min 54 s; the notebook's own guess (10–15 min) was 4× too high. | done |

F25 (accounts after content) and F26 (votes date-only) are now confirmed. Anomalies closed: A3 (voter types), A4 (null parents, V28), A12 (date-only votes), A17 (content before accounts), A18 (ids by creation), A19 (events before accounts). Still open for layer 3: A1 (`AccountId` is DOUBLE with 16 NULLs), A6 (Title/Tags by type), A9/A10 (display-name fallbacks), A13 (repeated timestamps).

## 6. The two CLAIM mismatches, explained
- **VOT-01** (expected voters on types 5 and 8): only type 8 has a voter and type 5 is absent. My expectation came from a memory of the dump documentation that is out of date for this snapshot. It is now the regression fact `EXP-voter`.
- **COM-01** (expected no Community row in the task): the account is `Id 0` and is in the population with 42 rows. I expected the manifest filter `id != -1` to remove it. RelBench renumbers keys, so it removes nobody. It is now the regression fact `EXP-community`, and the decision is JOINT (§8).

## 7. What a green run does not prove [LIM]
- **Staging is faithful, not "correct".** The digest proves staged = source. It cannot show the source is right; that is why the keys, joins, footers and label reproduction exist as separate checks.
- **The orphans created by the cutoff are counted and compared with run 1.3a (FK-04) but not explained by an independent identity.** A future check could equate them with "children dated ≤ cutoff whose parent is dated after it".
- **The Community and #402 rows are measured, not explained.** Who the 306 pre-account users are, and why their posts predate their accounts, needs a look at the rows (layer 3).
- **The negative control used 4 of 39 seeds whose 730-day window fits the data.** It shows the comparison can tell horizons apart; it does not map the horizon curve.
- **The label reproduction uses staged data.** That is the same database RelBench builds for train and val (the cutoff is the test seed), but it never exercised the test label window, by design.
- **`child_before_parent` is not meaningful for votes at sub-day resolution (OD-7);** the largest gap of 0 days is what shows it.
- **The manifest records the repo commit, not the notebook file's hash (OD-9).**
- I cannot see the two figures rendered; both parse as XML and carry the expected labels.

## 8. Decisions needed
| ID | Question | My recommendation |
|---|---|---|
| PR-003 | Approve this PR (step 1.3 done; step 1.4 folded in) | approve |
| ADR-0001 | Accept the 91-day horizon on the E-P side, now with evidence; send to Aditya | accept; send |
| ADR-0002 | Pin DuckDB 1.3.2 and huggingface_hub 1.33.0 | approve |
| ADR-0003 | Times are naive, read as UTC, never converted | approve |
| ADR-0004 | Staged snapshot: cutoff applied, types as stored, versioned, immutable, md5-anchored in git | approve |
| JOINT-1 | Community account (K3): keep the 42 rows, flag them, report metrics with and without | keep + flag |
| JOINT-2 | Attribute-existence rule for #402 rows (T5): an entity attribute is usable at t only if the entity existed at t | adopt |
| JOINT-3 | Tell Aditya: the Hugging Face files hold data to 2023, apply the cutoff (S2) | send now |
| G0 | Close Phase 1 on `GATE_G0.md` | close after the above |

## 9. Next
Gate G0, then layer 3 (schema and quality). Its inputs are the open rows of `docs/constraints.md`; its design is in the layer 3 study. No layer 3 code runs before PR-002 and PR-003 are approved.

Approval: ____________________ (P) · Date: __________
