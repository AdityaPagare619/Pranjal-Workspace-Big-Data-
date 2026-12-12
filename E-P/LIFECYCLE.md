# E-P lifecycle

**What this file is:** the engineering map of E-P: what we build, in which order, why, and where we are now. `WORKFLOW.md` says how each step is documented; this file says what the steps build. It changes when a phase plan changes or a step closes.

**You are here:** the live position, progress and log are in `STATUS.html`. In short: Phase 1 passes on the E-P side (gate G0 proposed) and run 1.3a is valid. Code for layers 3 to 7 is written as five notebooks (2.1, 3.1, 3.2, 4.1, 4.2) and checked on synthetic fixtures only; none has run on real data yet. A layer counts as done after a valid run, so the position is "run 2.1 next".

```
 1 Frame ─ 2 Lock & land ─ 3 Stage & validate ─ 4 Analytics ─ 5 Features ─ 6 Model ladder ─ 7 Evaluate ─ 8 Operate & report
   done        done            ▲ step 1.3            ·             ·              ·              ·              ·
 ═══ spines through every stage: VERIFY (contracts, checks, expectations) · TIME (known before the seed) · COST (timings, effort) ═══
```

## 1. Why E-P exists, and what counts as winning

ZFRDL claims that a GNN that reads the database directly beats the usual route of flattening tables into one feature table, and that it saves human effort. On this task the published gap is 27 AUROC points: raw-table LightGBM 63.39 vs GNN 90.59. But that baseline saw only the `users` table, and `users` holds no behaviour at all (finding F11). Nobody has measured how much a disciplined engineer's SQL recovers on this snapshot.

E-P is that measurement, and its currency is trust, not the highest score:
- A weak E-P turns ZFRDL's comparison into a straw man that fails review.
- A strong, leak-free E-P makes whatever gap remains real, and the effort saved real.
- So E-P wins by being the strongest honest conventional route, with its cost measured.

For Pranjal it is also the portfolio: staging, data contracts, point-in-time SQL, evaluation statistics and cost benchmarks are the daily work of a data or ML engineer. The same pipeline pattern (a point-in-time feature store feeding an engagement or churn model) is what companies run in production.

Objectives (accepted 2026-12-10): **O1** gap closed · **O2** which signals close it · **O3** what it costs · **O4** whether every number can be trusted.

## 2. The E-P lifecycle against the standard data-science lifecycle

| # | Standard stage | E-P stage | What is different here, and why | Layer | Phase |
|---|---|---|---|---|---|
| 1 | Problem identification | **Frame and contract** | The prediction task is fixed by the benchmark. We verify it rather than design it. Our own decision question is O1–O4. | 1 | 1 |
| 2 | Data collection | **Lock and land** | Nothing is collected. A pinned, hash-verified snapshot is landed on Colab. "How the records were created" means the Stack Exchange dump rules plus RelBench's conversion code (re-indexing, dropped columns). | 1–2 | 1 |
| 3 | Cleaning and preprocessing | **Stage and validate, read-only** | We may not clean: population, labels and splits are shared with E-A. Staging only projects columns, keeps rows up to the cutoff and conforms types, and each operation is proven lossless. Defects become rules applied inside the features, never edits to the data. | 2–3 | 1–2 |
| 4 | EDA | **Point-in-time analytics** | The unit is (user, seed), not the user, so every statistic is "as of seed t" over train seeds. The EDA exists to choose feature families (O2), with denominators stated. | 4 | 3 |
| 5 | Feature engineering and selection | **Point-in-time SQL features** | Features are message passing written by hand: aggregates along relational paths (user → own posts → votes received…), strictly before the seed, at the task grain. | 5 | 3 |
| 6 | Model building | **Model ladder** | Several models, each with one purpose: Dummy → Logistic → RF → EP-RAW → EP-REF → EP-OWN, all with the same tuning budget. | 6 | 4 |
| 7 | Evaluation and optimisation | **Evaluate, ablate, diagnose** | Official AUROC on test, once. AUPRC and calibration, paired bootstrap by user, an ablation per family, and gap closed against E-A's GNN on identical rows. | 7 | 4 |
| 8 | Communication and monitoring | **Operate, cost and report** | There is no production, so monitoring is replayed: rolling backtests over the 46 seeds, drift, a simulated data refresh, a second task. Cost is a result, not overhead. | 8 | 5 |

**Three spines run through every stage.** They are not stages.
- **Verify.** Every run writes, audits, then publishes. A HARD check failure stops publication. Every published fact goes into `configs/expectations.yaml`, and every later run re-asserts it. That is monitoring from day one.
- **Time.** A value may be used at seed t only if it was known before t. Staging removes every row after the test cutoff, so the test label window does not exist anywhere downstream.
- **Cost.** Every run records stage timings and peak memory, and the effort log records human hours. O3 is built from these as we go, not reconstructed at the end.

**One boundary:** the shared contract with E-A (snapshot, task rows, labels, splits, evaluator, prediction schema). Everything else is route-local, and E-P never consumes E-A artefacts.

## 3. Multi-scale map

```mermaid
flowchart LR
  subgraph P[Project]
    Z[ZFRDL thesis] --> EA[E-A · GNN on the database]
    Z --> EP[E-P · SQL + tabular ML]
    EA --- K[Shared contract]
    EP --- K
  end
  subgraph D[Database · rel-stack @ 21d7284d]
    U[users · no behaviour] --- PO[posts] & CO[comments] & VO[votes · 99.6% anonymous] & BA[badges] & PH[postHistory]
    PO --- PL[postLinks]
    T[task row = user × seed] --> U
  end
  subgraph E[Environment]
    L[Laptop · write and review] -->|code bundle| C[Colab · run]
    H[Hugging Face · pinned commit] -->|land + hash| C
    C -->|run zip| L
  end
  EP --> D
  D --> E
```

**Signal paths.** These are the core of O2. A GNN learns aggregates along these paths automatically; E-P writes them as SQL, one family per rung, and the ablation ladder adds one rung at a time.

```
rung 0  user's own row (account age, Id order)                      → EP-RAW level; published ~63–65
rung 1  user → own posts, comments, attributable votes              → recency, frequency  (RFM)
rung 2  user → own events over time                                 → gaps, trend, regularity  (temporal shape)
rung 3  user → own posts ← votes, comments, answers by others       → feedback received  (2-hop)
rung 4  user → own posts ← others → those users' recent activity    → neighbourhood  (3-hop, topology)
rung 5  user → badges · postHistory edits · tags                    → cross-table and topic context
```

NVIDIA's four signal types that are "lost by flattening" map onto these rungs: multi-hop = 3–4, temporal shape = 2, topology = 4, cross-table combinations = 5. O2 reports which of them SQL recovered.

## 4. Phase plans

### Phase 1 · Lock and stage (layers 1–2) · gate G0
**Done:** 1.1 source lock and inventory; 1.2 task facts; 1.3 land, stage, publish, integrity and label reproduction (run 1.3a valid, 199/199 HARD; step 1.4 folded in). PR-002 and PR-003 await approval.
**Next: gate G0, then Phase 2 (layer 3).** What each part proved is in `LAYER_STUDY.md` of the layer; the constraints are in `docs/constraints.md`.

| Part | What | Why this way |
|---|---|---|
| Raw landing | Download the 7 table files, train, val and both manifests (≈ 1 GB) and verify every SHA-256. The test file is never landed; its two key columns are read remotely. | Hashing the exact bytes we query closes the remaining provenance gap. Local reads make the many integrity scans fast. 1 GB is trivial on Colab. Labels never reach our disk. |
| Calibration | Synthetic fixtures with planted defects; each instrument must find exactly its defect. | A check that cannot fail tells us nothing (lesson OD-4). This measures the instruments before they measure the data. |
| Source checks | PK null/unique; Id = row position (RelBench key contract); Id order = time order; no sub-microsecond times; code values. | RelBench re-indexes keys after sorting by time. If that holds, `users.Id` is a tenure proxy and user −1 no longer exists. |
| Staging v1 | Key, FK, time and code columns (33 columns, ≈ 76 MB); rows with time ≤ 2021-01-01; times cast to TIMESTAMP after proving the cast is lossless; a content digest of the rows before and after the write. | Staging = RelBench's own `get_db(upto_test_timestamp=True)` minus text. Nothing after the cutoff exists downstream, so a test label cannot be computed even by accident. The digest proves the file holds exactly the projected rows, whatever the file encoding. |
| Integrity | 11 FKs, on raw and staged data: nulls, orphans, children dated before their parent; fan-out p50/p95/p99/max. | Orphans and fan-out decide how every feature join behaves. Children before parents are the cause of #402. |
| Labels | Regenerate train seeds from RelBench's rule; run the manifest SQL at 91 days; require every train/val row and label to match. Regenerate the test population from keys only. | This proves our reading of the target. It also settles ADR-0001, together with RelBench's own guard that rejects a horizon longer than the 92-day val→test gap. |

**Gate G0:** `GATE_G0.md` checks the phase contract's seven exit items. ADR-0001 is accepted on the E-P side; ADR-0001 and the JOINT items go to Aditya.

### Smoke slice · the walking skeleton · right after G0
- **What:** rung 0 and rung 1 features, a Dummy model and default LightGBM. Train on the train seeds; score val only; write predictions in the shared schema. Labelled "smoke": no test, no tuning.
- **Why before Phase 2:**
  - It proves the whole path (grain, time safety, evaluator, export) before we invest in depth.
  - Rung 0 should land near the published raw baseline (val 65.12), which calibrates our harness against the literature.
  - It gives the first estimate of gap closed.
  - It tells Phase 2 which data carries signal, so cleaning effort follows evidence (rule 4).
- **How:** DuckDB `ASOF JOIN` finds the last event strictly before each seed. Windowed counts are cumulative counts differenced at the seed and at seed − window. Cost is O(n log n), instead of re-scanning history for each of the 48 seeds.

### Phase 2 · Quality and rules (layer 3) · gate G1
- **Input:** the 1.3 integrity report plus the smoke slice's signal ranking.
- **Method:**
  - Classify each anomaly as a source artefact, a benchmark artefact, real behaviour or a defect.
  - Give it a rule: keep · flag · exclude inside features · JOINT escalation.
  - Write a SQL test for the rule.
  - Rules live in `configs/quality_rules.yaml` and are applied by the feature SQL; staged data is never edited.
- **Known candidates:**
  - anonymous votes (only favourites are attributable);
  - comments by deleted users (null UserId);
  - the Community account inside the population;
  - events before the account (#402) and the rule "an entity attribute exists at t only if the entity existed at t";
  - postHistory's initial-revision rows duplicating post creation;
  - date-only votes on seed days;
  - profile text that is a snapshot from the dump date;
  - heavy-tailed activity and possible bots.
- **G1:** every finding has a rule and a test, and the quality report is shared with E-A.

### Phase 3 · Analytics and features (layers 4–5) · gate G2
- **EDA, one question per rung:**
  - dormancy curve P(active next 91 d | days since last activity);
  - frequency dose-response;
  - gap regularity and trend (last 91 d vs the 91 d before);
  - feedback received → return;
  - partners' activity;
  - cohort, tenure and site-maturity drift.
- **Discipline:** design decisions use train seeds and an inner temporal validation on the last train seeds. Val has one seed and 2,411 positives, so val evaluations are budgeted and logged. Otherwise we overfit val by repeated looking.
- **Features:**
  - one SQL file per family in `sql/features/`;
  - the spine = all task keys;
  - aggregate each path strictly before the seed, then join; fan-out from 1.3 bounds the join size;
  - NULL means "never" and 0 means "none in the window";
  - one feature-register row per feature.
- **Tests:**
  - the key set equals the task keys exactly;
  - boundary fixtures (an event at the seed is excluded);
  - truncation invariance: features computed from data cut at the seed equal features computed from all staged data;
  - deterministic content digests.
- **Storage:** feature tables are persisted to Google Drive, because from here on they are expensive to rebuild.

### Phase 4 · Models and errors (layers 6–7) · gate G3
- **Ladder:**
  - Dummy;
  - Logistic (standardised, interpretable);
  - RF;
  - EP-RAW, which follows RelBench's raw-entity protocol and is the anchor (~63–65 test);
  - EP-REF: the upstream user-study SQL preserved, plus an audited adaptation with every deviation logged;
  - EP-OWN with its rung ablations.
- **Protocol:** the same tuning budget per track, at least 3 random seeds, early stopping on the inner temporal split, selection on val, test once per final track.
- **Metrics:** AUROC (official), AUPRC (base rate 2.81% on val), log loss, Brier score, reliability curves, precision@k.
- **Statistics:** paired bootstrap by user for every difference and for gap closed, so every number has an interval.
- **Errors:** by tenure, recency, activity level and cohort. SHAP values are read as association, never as cause.
- **With E-A:** predictions on identical keys give gap closed with a confidence interval.
- **Environment:** tuning on Colab's ~2 vCPUs is slow. Kaggle CPU sessions (about 4 cores and 30 GB) are the fallback; every manifest records the hardware.

### Phase 5 · Operate, cost and report (layer 8) · gate G4
- **Monitoring replay:**
  - a rolling-origin backtest: train on seeds ≤ k, score seed k+1, over the last ~12 seeds;
  - AUROC, AUPRC and calibration over time;
  - feature drift (PSI).
- **Refresh test:** append one quarter of data and compare an incremental feature recompute with a full one: time and lines changed.
- **Second task:** user-badge on the same database. We measure marginal effort and code reuse, against the paper's 12.3 h and 878 lines (RDL: < 1 h and 56 lines).
- **Compute:** cold vs warm runs, `EXPLAIN ANALYZE`, peak RAM, and measured growth curves for history length and seed count.
- **Report:** the effort log on the paper's 5 steps (platform vs marginal), model cards, and the side-by-side packet for E-A.

## 5. Open questions, and where each gets answered

| Q | Question | Why it matters | Answered by |
|---|---|---|---|
| Q1 | How much of the gap do recency and frequency alone close? | If most of it, the GNN's edge here is automation, and O2 is about the last points | smoke slice, Phase 4 |
| Q2 | Does the manifest SQL reproduce the shipped labels exactly? | It is our understanding of the target | 1.3 · LBL-01 |
| Q3 | Is the Community account in the population? | An always-active pseudo-user is an easy positive; any fix is JOINT | 1.3 |
| Q4 | Are Ids in time order? | Then `Id` is a tenure proxy for EP-RAW and for E-A's node inputs | 1.3 · KEY-03 |
| Q5 | What does E-A's GNN score without text? | It is the denominator of gap closed | E-A |
| Q6 | Do the early seeds (2010–2011, 17–34% positive) help or hurt? | Training window and drift | Phases 3–4 |
| Q7 | How many val evaluations can we afford? | Adaptive overfitting on one seed | Phase 3 budget |
| Q8 | Does the conventional route reuse cleanly on user-badge? | The centre of O3 | Phase 5 |

## 6. Terms

| Term | Meaning here |
|---|---|
| Grain | What one row means. The task grain is one (user, seed). |
| Seed, cutoff | The prediction time t. Inputs must be dated before it. The test cutoff 2021-01-01 is the end of all staged data. |
| Label window | (t, t + 91 days]. The label is 1 if any post, comment or attributable vote falls inside it. |
| Population | The users with any such event at or before t (≤). It only grows over time. |
| Point-in-time (as-of) | Computing a value exactly as it was known at t. `ASOF JOIN` is the SQL tool for it. |
| Leakage | Information from after t, or from the test labels, reaching a model. Types: temporal (future events), target (label-derived inputs), split contamination (test inside training or tuning), adaptive (tuning by repeatedly looking at val). |
| Entity, referential, domain, temporal integrity | PK unique and non-null · every FK value has a parent · codes take only known values · a child is not dated before its parent. |
| Orphan, fan-out | An FK value with no parent row · the number of child rows per parent, which sets how much a join multiplies rows. |
| Content digest | md5 over the rows in key order, independent of file encoding. It proves two tables hold identical data. |
| Write → audit → publish | Results are written to a temporary folder, checked, and only then published. A failed run is marked `__FAILED`. |
| Expectation | A published fact that every later run re-asserts (`configs/expectations.yaml`). This is how a pipeline monitors itself. |
| Metapath, message passing | A path of table hops (user → post → vote). A GNN aggregates along such paths with learned functions; SQL aggregates along them with chosen functions. |
| Walking skeleton | The thinnest end-to-end version of the whole pipeline, built first to prove the connections. |
| Repeated measures | One user appears at many seeds (16.3 rows on average), so rows are not independent. |
| Prevalence shift | The positive share changes over time (train 5.00%, val 2.81%). Calibration and thresholds must come from val. |
| AUROC, AUPRC | Ranking quality over all thresholds · precision-recall area, whose baseline equals the positive share. |
| Paired bootstrap | Resample users, score both models on the same resample, and read the interval of the difference. |
| Gap closed | (AUROC EP-OWN − AUROC EP-RAW) ÷ (AUROC GNN − AUROC EP-RAW), on identical rows. |
| PSI | Population stability index: how far a feature's distribution has moved between two periods. |
