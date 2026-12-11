# PR-002 · Step 1.2 — Task file facts
**Phase 1 · layer 2 · Owner:** Pranjal (E-P) · **Prepared by:** E-P companion · **Date:** 2026-12-11
**Evidence:** `runs/run_1_2a/` (2026-12-10 18:23–18:24 UTC, 23/23 HARD, 1 CLAIM mismatch) · run log `runs/RUN_LOG.md` · notebook `step_1_2_task_facts.ipynb`
**Status:** PROPOSED, waiting for Pranjal's approval. Step 1.3 starts after approval.
Evidence classes (kit README): **[E-P]** our result · **[UP]** upstream implementation · **[PUB]** published research · **[HYP]** hypothesis · **[LIM]** limitation.

## 1. Summary
- One task row is `(OwnerUserId, timestamp)`: unique in every split, no nulls, no orphan users, labels only 0/1. **[E-P]**
- 46 train seeds, exactly 91 days apart, 2009-04-16 → 2020-07-02; val 2020-10-01; test 2021-01-01 (92 days later). **[E-P]**
- The population only grows: no user ever leaves it. Prevalence falls from 34.4% (2010-10-14) to 3.0% (2020-07-02) while positives stay near 2,400–2,700 per seed, so the decline is a denominator effect. **[E-P]**
- Positives equal the paper exactly: train 68,020 (5.00%), val 2,411 (2.81%). **[E-P] = [PUB]**
- relbench#402 is small: 1,613 train rows (0.119%), 13 val rows, 0 test rows. The 0 is guaranteed by upstream code. **[E-P] + [UP]**
- The one CLAIM mismatch (CLM-17) was a wrong expectation of ours: STATS's 97.39% is the share of test users seen in train **or val**. **[E-P]**
- The run is valid, but its CSVs have six format defects caused by the DuckDB → pandas → CSV chain on Colab (`runs/RUN_LOG.md`). The fix is an output contract (WORKFLOW.md §4–5). The files stay as returned.

## 2. Files in this PR
```
phases/phase_1_source_and_task_lock/
├── PHASE_CONTRACT.md                     = moved from docs/phase1_mini_contract.md, byte-identical
├── layer_1_…/step_1_1_…/                 = step 1.1 re-filed (PR-001, notebook, runs/run_1_1b, runs/run_1_1a__audit_invalid, figures/)
│   └── runs/RUN_LOG.md                   + intake hashes and verdicts for runs 1.1a and 1.1b
└── layer_2_staging_and_first_profile/step_1_2_task_facts/
    ├── step_1_2_task_facts.ipynb         = moved, unchanged
    ├── runs/run_1_2a/                    = run outputs, unchanged (8 files)
    ├── runs/RUN_LOG.md                   + intake hashes, verdict, defects OD-1…OD-6
    └── PR-002_step-1.2_task-facts.md     + this document
WORKFLOW.md                               + the pattern for every phase, layer and step (PROPOSED)
docs/migration_2026-12-11.md              + 36 moved files, SHA-256 identical before and after
docs/dashboard/{data.js, app.js}          ~ new paths, step 1.2 results, seed table and figures
README.md, configs/dataset.yaml, docs/*.md ~ links to the new layout
```

## 3. How upstream builds these files [UP]
Read on 2026-12-11 from `github.com/stanford-star/relbench`, branch `main`. That is today's code, not necessarily the code that produced our pinned files, so every point below is a prediction that our data either confirms or contradicts.

| Upstream rule (file) | What it predicts | Our data (run 1.2a) |
|---|---|---|
| Train seeds = `date_range(val − 91 d, back to the database's earliest timestamp, step −91 d)`; val and test get one seed each (`base/task_base.py`, `_get_table`) | 46 seeds; the next one back (2009-01-15) falls before the data start, 2009-02-02 | 46 seeds; first 2009-04-16 ✔ |
| Test labels need the data to reach test + 91 d, or the code raises an error (`_get_table`) | data reaches at least 2021-04-02 | test labels exist ✔ (V17 partly evidenced; measured in 1.3) |
| Every split drops users whose Id is not among the users that exist up to 2021-01-01 (`filter_dangling_entities`, `base/task_entity.py`) | no task row belongs to an account created after 2021-01-01 | test: 0 rows from accounts created after the seed ✔ |
| Keys are rewritten to `0…n−1` after sorting each table by its time column (`byod/reindex_dataset.py`); loading rejects anything else (`base/dataset.py`) | `users.Id` follows account creation order; there is no user `−1`, so the task SQL's `u.id != -1` filters nothing | consistent (333,784 distinct non-null Ids); order not yet tested → A18, step 1.3 |
| `Table.upto` keeps rows with time ≤ cutoff (`base/table.py`) | population uses ≤ seed, as the manifest SQL says | 0 users drop out between seeds ✔ |
| The stack generator removes current-state columns as "time leakage": Reputation, Views, Up/DownVotes, LastAccessDate, Score, ViewCount, AnswerCount, CommentCount, FavoriteCount, AcceptedAnswerId, LastActivityDate, ClosedDate, BountyAmount… (`provenance/stack.py`) | no behavioural numeric columns | F4 and F11 now have their cause ✔ |
| `stats()` defines entity overlap as train ∩ test ÷ test (`base/task_entity.py`) | 94.774% | STATS file says 97.39% ✘, see §6 |
| A provenance script regenerates forecast labels from the manifest SQL and compares them (`provenance/check_provenance.py`); the stack generator is listed as "runnable", not "reproduces published" (`provenance/README.md`) | upstream has a label check, but there is no recorded pass for rel-stack | step 1.3 reproduces the labels ourselves |

## 4. Facts established [E-P]
| Fact | Value | Check | Register |
|---|---|---|---|
| Rows per split | train 1,360,850 · val 85,838 · test 88,137 (= run 1.1b) | TSK-02 | V20 |
| Key | `(OwnerUserId, timestamp)` unique; 0 nulls in user, seed and train/val label | TSK-03, TSK-04 | V21 |
| Every task user exists in `users` | 0 orphans in all three splits (NOT EXISTS) | TSK-05 | V22 |
| `users.Id` | 333,784 distinct, 0 null | USR-00, USR-01 | V11 (users only) |
| Split dates | val one seed 2020-10-01 · test one seed 2021-01-01 · last train seed 2020-07-02 | TSK-07 | V23 |
| Seed spacing | train 91 d every time · val 91 d after the last train seed · test 92 d after val | CLM-10…13 | V20 |
| Labels | only 0/1 · train 68,020 positives (4.998%) · val 2,411 (2.809%) | TSK-06, CLM-16 | V24 |
| Train users | 83,531 distinct, each in 16.3 rows on average | split_summary | — |
| Test labels | never selected: the test relation held only `OwnerUserId, timestamp` | D3-01 | D3 |

Reconciliations, all exact:
- Σ rows over the 46 train seeds = 1,360,850. Σ positives = 68,020.
- Users at the first seed (6) + new users over the next 45 seeds = 83,531 = distinct train users = rows at the last train seed.
- val 85,838 = 83,531 + 2,307 new · test 88,137 = 85,838 + 2,299 new.
- 85,838 ÷ 88,137 = 97.39% = the STATS overlap value.

## 5. Population and prevalence per seed [E-P]
Figures (generated by the run): `runs/run_1_2a/figures/fig_01_population_per_seed.svg` (carried vs new users per seed, stacked) and `fig_02_prevalence_per_seed.svg` (positive share per seed; val marked; dashed line = train overall 5.00%). The console's Data tab shows both, plus all 48 seeds as a table.

| Seed | Split | Rows (users) | New at this seed | Positives | Positive share |
|---|---|---|---|---|---|
| 2009-04-16 | train | 6 | 6 | 0 | 0.000% |
| 2010-07-15 | train | 10 | 3 | 4 | 40.000% |
| 2010-10-14 | train | 517 | 507 | 178 | 34.429% |
| 2012-10-11 | train | 6,518 | 1,151 | 764 | 11.721% |
| 2014-10-09 | train | 20,657 | 2,114 | 1,548 | 7.494% |
| 2016-10-06 | train | 41,417 | 2,853 | 2,338 | 5.645% |
| 2018-10-04 | train | 64,782 | 2,546 | 2,438 | 3.763% |
| 2020-07-02 | train | 83,531 | 3,107 | 2,535 | 3.035% |
| 2020-10-01 | val | 85,838 | 2,307 | 2,411 | 2.809% |
| 2021-01-01 | test | 88,137 | 2,299 | withheld (D3) | withheld |

Reading:
- **Site start.** Seeds up to 2010-07-15 hold 6–10 users; 2010-10-14 jumps to 517. Cross Validated opened in mid-2010, so the 2009 events are probably content migrated from other sites (A17, tested in 1.3). **[HYP]**
- **Denominator effect.** Since 2017 positives stay between 2,353 and 2,742 per seed while the population grows by 2,300–3,200 per seed. Dormant users accumulate and almost never return.
- **Consequence, H-1:** "days since last activity" alone should separate most negatives. That would explain much of the published 27-point gap, because raw LightGBM sees no activity at all. Our first SQL feature tests this on val. **[HYP]**

## 6. Claims tested
| Check | Claim | Result |
|---|---|---|
| CLM-10…13 | 91-day spacing, val and test placement | PASS |
| CLM-14 | first train seed on or after the data start (2009-02-02) | PASS (2009-04-16) |
| CLM-15 | nobody leaves the population | PASS (0) |
| CLM-16 | positives = paper (68,020 · 2,411) | PASS, exact |
| CLM-18 | every val user is in test | PASS (0 missing) |
| CLM-17 | 97.39% of test users appear in train (STATS) | MISMATCH: 94.774% |

**CLM-17 explained.** Train users ⊆ val users ⊆ test users (CLM-15, CLM-18). So train ∪ val = the 85,838 val users, and 85,838 ÷ 88,137 = 97.39% exactly. STATS's number is the share of test users seen in train **or val**. Upstream's current `stats()` code computes train only, which gives our 94.774%. The STATS file and today's code disagree; the data agree with both readings. Lesson for us: a CLAIM check must use the claim's own definition, and we read the definition before writing the check. When either number is quoted, cite it as "94.77% in train; 97.39% in train or val".

## 7. relbench#402 [E-P]
| Split | Rows | Account created after the seed | Created exactly at the seed |
|---|---|---|---|
| train | 1,360,850 | 1,613 (0.119%) | 0 |
| val | 85,838 | 13 (0.015%) | 0 |
| test | 88,137 | 0 (by construction, §3) | 0 |

- These users are in the population because some of their posts, comments or votes are dated **before** their own account. Likely causes: migrated posts, or merged accounts. Step 1.3 measures which tables and how large the gap is (V18). **[HYP]**
- The "exactly at the seed" column is uninformative (OD-4). Seeds are midnights and account times carry full precision, so it would be 0 almost regardless of the data. It will not be repeated.
- **Downstream trap, a leak:** for these 1,626 rows the `users` row did not exist at the seed. "Account age at the seed" comes out negative, and any `users` column describes the future. Rule proposed for layer 5: an entity attribute is usable at seed t only if the entity existed at t; otherwise it is NULL with a flag. This is a time rule, so it is **JOINT** with E-A, whose user nodes carry the same columns.
- Profile columns (DisplayName, Location, AboutMe, WebsiteUrl) are snapshot values from the dump date, so they are slightly "from the future" for every row. **[LIM]**

## 8. Findings and anomalies (new)
| ID | Finding | Status | Next |
|---|---|---|---|
| F16 | Population is cumulative: train ⊆ val ⊆ test users | done | — |
| F17 | Prevalence decay is a denominator effect (positives flat since 2017) | done | layer 4 |
| F18 | Seed generation matches upstream code: val − k·91 d, k = 1…46 | done | — |
| F19 | #402: 1,613 train and 13 val rows; 0 in test by construction | done | 1.3 cause |
| F20 | STATS overlap = train ∪ val (97.39%); train only = 94.774% | done | — |
| F21 | Repeated measures: 16.3 rows per train user | done | layer 6 |
| F22 | Prevalence shift, train 5.00% vs val 2.81%: calibrate and choose thresholds on val | done | layer 6 |
| F23 | Upstream removed every current-state column as leakage; this is the cause of F4 and F11 | done | — |
| A18 | `users.Id` probably follows account creation order (upstream re-indexing) | open | 1.3 |
| A19 | Some events are dated before their author's account | open | 1.3 |

## 9. What this changes downstream
- **Feature grain:** one row per `(OwnerUserId, timestamp)`; 1,360,850 train rows; every feature table must reproduce this key set exactly.
- **Validation:** rows of one user are correlated across seeds. Tuning uses the official val seed; any inner validation splits by seed (time), never by random rows. Confidence intervals resample users.
- **Statistical power:** val and test hold one seed each, so their rows are independent. With 2,411 val positives, the Hanley–McNeil approximation gives a 95% interval of about ±0.8 AUROC points at AUROC 0.90 and ±1.2 at 0.65. Model-versus-model differences use a paired bootstrap on the same users, which is tighter. AUPRC and subgroup numbers are noisier and always get intervals.
- **Metrics:** AUROC (official), AUPRC (baseline = prevalence: 2.81% on val), calibration measured on val. Accuracy is never used.
- **Training window:** the 2010-10 to 2011-10 seeds have 17–34% prevalence and at most 2,575 users each. "All 46 seeds" versus "recent seeds only" is a real modelling choice and becomes an O2/O3 experiment.
- **Ids:** if A18 holds, `OwnerUserId` encodes account age. EP-RAW must decide whether the raw Id is an allowed feature, and E-A should know the same.

## 10. Next: step 1.3, the fast approach (needs your yes)
1. **Stage once.** Copy the key, time and code columns of the 7 tables (≈ 75 MB) plus the task keys (test without labels) from the pinned commit to Google Drive as Parquet, with a hash manifest. Every later query reads this copy: seconds instead of re-streaming from Hugging Face. This is layer 2's real job, and it settles D4.
2. **One run closes Phase 1.** Steps 1.3 and 1.4 merge: PK/FK integrity, fan-out, code values, time ranges, events before the account, date-only votes; then the manifest SQL reproduces the train/val labels exactly; test membership is checked from keys only. Gate G0 follows.
3. **SQL in files, code in a package.** Queries live in `sql/`, the harness (session, pins, `check()`, typed publish, manifest) in `src/ep/`; the notebook only drives them. Code reaches Colab through a GitHub repo (preferred) or an uploaded zip.
4. **Thin slice next.** One SQL feature family (recency + frequency) with Dummy and LightGBM, labelled a smoke run, on val only. It checks EP-RAW against the published ~65 val and gives the first gap-closed estimate (H-1).
5. **Leaner papers.** Each step: the notebook's first cell is the brief, then the run log and one PR. Each layer: one study document. Each fact has one home.

## 11. Decisions needed
| ID | Question | My lean |
|---|---|---|
| PR-002 | Approve this PR (step 1.2 DONE) | approve |
| WF | Approve WORKFLOW.md v1, including the output contract | approve |
| FAST | Approve §10, items 1–5 | approve all |
| D5 | GitHub repo for the code: public or private? (Data never goes to git.) | public: it is your portfolio |
| P2 | Pin `duckdb==1.3.2` and `huggingface_hub==1.33.0` (ADR-0002) | approve |
| JOINT | #402 entity-attribute rule (§7), for Aditya with ADR-0001 | send with ADR-0001 |

## 12. Limitations of this step [LIM]
- I validated both figures as XML and read their text, but I cannot see them rendered.
- The upstream code is today's `main`. The pinned files may come from an older version; §3 lists predictions, not proof.
- Intake hashes were taken on the laptop, because the run manifest held none.

Approval: ____________________ (P) · Date: __________
