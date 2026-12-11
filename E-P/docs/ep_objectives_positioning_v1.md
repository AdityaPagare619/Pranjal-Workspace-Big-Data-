# E-P Objectives & Positioning v1

**Status:** ACCEPTED by Pranjal, 2026-12-10, for E-P scope. Items marked **JOINT** need Aditya (E-A) via ADR-0001 and a contract v1.1.
**Replaces:** the E-P mission wording in the kit wherever the two conflict. The facts behind each claim are in PR-001 (step 1.1 folder under `phases/`) and the sources named below.

## 1. Positioning

Step 1.1 verified that `users` has no behavioural columns. There is no Score, Reputation, ViewCount or AcceptedAnswerId, and upstream also dropped the all-NaN `ProfileImageUrl` (commit `4ad3eaf`). So everything that says whether a user returns in the next 91 days lives in the event tables (posts, comments, attributable votes) and in their timing. That explains why this task has the largest published gap in RelBench: raw-table LightGBM scores 63.39 test AUROC, while the GNN scores 90.59.

E-P's job is not to lose that contest by 27 points. E-P measures four things:
- how much of the gap disciplined, time-safe SQL feature engineering recovers
- which relational signals do the recovering
- what it costs to build, extend and refresh
- whether the whole comparison stays leakage-safe

## 2. Already established: we use these results and don't re-prove them

| Claim | Number | Source (evidence class) | How E-P uses it |
|---|---|---|---|
| GNN far above raw-table LightGBM on user-engagement | test 90.59 ± 0.09 vs 63.39 ± 0.26; val 90.21 vs 65.12 | RelBench paper, NeurIPS 2024 (published) | EP-RAW becomes a calibration anchor: landing at ~63–65 proves our evaluation harness matches the literature. |
| RDL matches or beats an expert data scientist on 11 of 15 node tasks | per-task values appear only in a figure | paper §6 (published) | No text-recorded expert number exists for this task on the cleaned v1 snapshot, so our EP-REF and EP-OWN results are new evidence. |
| Per-task effort: 12.3 h → ~0.5 h, 878 ± 77 → 56 ± 8.8 lines | marginal effort only; reusable infrastructure excluded on both sides | paper §6 (published) | We log marginal and platform effort separately, using the paper's 5 steps. |
| Class balance | train 5.0% positive, val 2.81% (test also published, never used) | paper task table (published) | Imbalance shapes the metrics: AUROC is official, AUPRC is mandatory support, accuracy is banned. |
| Task semantics | 91-day window; the stats-exchange site (Cross Validated) | paper appendix + pinned manifest | Closes F1, pending JOINT ADR-0001. |
| Graph gains depend on structure | adaptive sampling −8.3% on rel-stack post-post-related | NVIDIA doc 15 (vendor) | "Graphs always win" isn't a hypothesis worth testing. |

## 3. What E-P uniquely adds

| ID | Objective | Question | Success evidence |
|---|---|---|---|
| O1 | Conventional frontier | How far do EP-RAW → EP-REF → EP-OWN get on the pinned v1 snapshot? | Aligned predictions, ≥ 3 seeds, frozen test. Headline metric: **gap closed** = (AUROC EP-OWN − AUROC EP-RAW) / (AUROC GNN − AUROC EP-RAW), using E-A's measured GNN on the same examples. The published 90.59 is context only. |
| O2 | Mechanism | Which signals close the gap? | An ablation ladder: user-only → + recency → + windowed frequency → + cadence (gaps, acceleration) → + 2-hop (votes and comments received on own posts) → + neighbour context (who answers or comments). Report AUROC and AUPRC per rung, and say which of NVIDIA's four "lost by flattening" signal types SQL recovered: multi-hop, temporal shape, topology, cross-table combinations. |
| O3 | Full cost | What does the conventional route cost to build, extend and refresh? | Effort log on the paper's 5 steps (platform vs marginal); task 2 = user-badge; cold vs warm runs; a snapshot-refresh test (a new month arrives: what recomputes, and how long it takes). |
| O4 | Leakage and provenance authority | Is every result trustworthy? | Pinned bytes, reproduced labels, strict `<` audits, the measured size of relbench#402, a test-label guard. All as HARD checks, PRs and ADRs. |

## 4. Model tracks: one purpose each

| Track | Purpose |
|---|---|
| Dummy | Prevalence floor (AUROC 0.5; AP ≈ prevalence). |
| EP-RAW | Calibration anchor; expected ~63–65. |
| EP-REF | Literature anchor: audited reproduction of the upstream expert SQL, with every deviation recorded. |
| EP-OWN | The headline comparator. |
| Logistic / Random Forest | Interpretable diagnostics on the EP-OWN features. |

## 5. Scale stance

- **Engine:** DuckDB + Parquet only, no Spark. The data is 5.4 M rows and 995 MB, and Phase 1 needs only ~75 MB of key, time and code columns.
- **Design for scale in the logic:** project only the needed columns; filter before aggregating; aggregate before joining; keep ordering deterministic; keep snapshots immutable and hashed; drive stages from config.
- **Measure, don't claim:** we report growth curves (history length, number of seeds), and vendor production numbers are never our evidence.

## 6. Who decides what about the data

| Decision affects… | Who decides | Examples |
|---|---|---|
| Population, labels or time | **JOINT** ADR with E-A | which rows exist, user −1, timezone, horizon |
| Representation inside E-P features | E-P, recorded in the shared quality report | null indicators, imputation, text-derived features, de-duplication inside aggregates |

Phase 1 stays read-only.

## 7. E-A side: refined objectives we propose to Aditya (context only; E-P doesn't build these)

1. Reproduce ~90 AUROC on the pinned snapshot, or document why not. The paper's RDL encoded text with PyTorch Frame, while the E-A spec excludes text at first, so that run must be labelled a scoped variant.
2. Run E-A-0 (no message passing) against E-A-1 on the same examples, and align the relation ablations with EP-OWN's feature families. That makes the comparison mechanism against mechanism.
3. Measure graph build and refresh cost with the same stage boundaries as E-P: ingest, materialise, train, infer.
4. Use the same class-balance reporting, the same strict `<` audit after sampling, and the same test-label guard.

## 8. What the side-by-side will eventually show

The comparison covers four things: the quality frontier, mechanism, cost (first task, second task, refresh) and reliability. Every E-P output follows a schema (prediction file, run manifest, feature catalogue, effort log), so a later AI-assistant layer can explain both routes from these artefacts without touching raw data.

LLMs are not the predictor. Serialised-LLM prediction averages 68.06 AUROC vs RDL's 75.83 (KumoRFM paper; vendor-published). They fit at most as a typed task-spec interface, as the main spec §12 already says.

## 9. JOINT items for Aditya (ADR-0001 + contract v1.1)

1. Horizon = 91 days (ADR-0001).
2. AUPRC and calibration become mandatory supporting metrics, because of the imbalance.
3. Effort protocol: the paper's 5 steps (EDA, ideation, feature engineering, tabular ML, post-hoc), with marginal and platform effort recorded separately.
4. Test-label guard: `test.parquet` contains labels, so both routes load only key + timestamp from it.
5. Shared facts from step 1.1: votes are 99.6% anonymous; null FKs probably mean "parent absent"; timestamps have no timezone; the CRLF hashing trap.

## 10. Next stage (proposal for discussion)

Phase 1, remaining steps:
- **1.2 Task facts.** Includes CLAIM checks against the paper (train positives 68,020; val positives 2,411), seed spacing, prevalence drift per seed, and the key and FK guards.
- **1.3 Keys, relationships, time.** Anti-joins, fan-out distributions, code values, and the UTC ADR.
- **1.4 Label reproduction.** 91 vs 730 days; the size of #402; test membership checked without labels.
- **Phase 1 gate.**

After Phase 1:
- **Layer 3:** quality report and cleaning ledger, shared with E-A.
- **Layer 4:** EDA designed around the O2 ablation families, so the analysis feeds the experiment instead of producing decoration.
