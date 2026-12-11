# Phase 1 mini contract — understanding rel-stack

**Status:** APPROVED by Pranjal on 2026-12-10 · **Date:** 2026-12-10
**Parties:** Pranjal (E-P owner, decides and runs) · E-P companion (writes code and reasoning, proposes) · the data (`stanford-star/relbench-v1`, folder `rel-stack`, commit `21d7284d`)
**Covers:** layer 1 (Contract) and layer 2 (Staging). Layer 3 does not start until the exit gate in §6 passes.

## 1. Why this phase exists
Every later layer depends on facts about this database: which tables exist, what one row means, which keys join, which time each record carries, and what the task actually predicts. Phase 1 establishes those facts once, from the data itself, and stores them so nobody has to re-count rows or re-guess joins later. Docs are treated as claims to test.

## 2. Pinned inputs
| Item | Value |
|---|---|
| Dataset repo | https://huggingface.co/datasets/stanford-star/relbench-v1 |
| Commit | `21d7284df2a9621c71f21bc4a1a30b7e8effb8dd` (2026-10-16) |
| Database | `rel-stack/db/*.parquet` — 7 tables, 995 MB |
| Primary task | `rel-stack/tasks/user-engagement/{train,val,test}.parquet` — 4.4 MB |
| Contract text | `rel-stack/manifest.yaml`, `rel-stack/tasks/user-engagement/manifest.yaml` |
| Expected sizes and hashes | `configs/dataset.yaml` |

## 3. Goals
These are the usual first goals of a data team meeting a new source (CRISP-DM's "data understanding" tasks: collect, describe, explore, verify quality), applied to our case.

| ID | Goal | Step |
|---|---|---|
| P1-G1 | Lock the source: prove the files on Hugging Face are byte-identical to the pinned commit. | 1.1 |
| P1-G2 | Describe the data: tables, rows, columns, types, sizes, declared keys. | 1.1 |
| P1-G3 | Understand the task as data: what one task row is, seed times, rows per split, label rate on train/val. | 1.2 |
| P1-G4 | Verify relational integrity and time coverage: PKs, FKs, fan-out, timestamp ranges, coded values. | 1.3 |
| P1-G5 | Verify the task definition from data: reproduce train/val labels from the manifest SQL; settle the horizon. | 1.4 |
| P1-G6 | Store every fact once (inventory, data dictionary v0, verification register). | all |

## 4. Rules for this phase
1. **Read-only.** No cleaning, deduplication or type changes. Problems become findings, not fixes.
2. **Heavy work runs on Colab.** This laptop never downloads `db/*.parquet`.
3. **Pinned reads only.** Always the commit above, never `main`.
4. **Test split.** Only `OwnerUserId` and `timestamp` may be read from `test.parquet`. Its `contribution` column is never read, counted or plotted.
5. **Write → audit → publish.** Each notebook is deterministic, ends with an audit, and publishes outputs only when every hard check passes.
6. **Two kinds of checks.** HARD = contract invariants; a failure stops the step. CLAIM = a statement from a document that we test; a mismatch becomes a finding.
7. **No E-A work.** Shared facts (inventory, quality results) may be shown to E-A; nothing is built for the graph route.
8. **Decide together.** A choice between options is discussed first, then recorded as an ADR.

## 5. Deliverables
| Deliverable | From |
|---|---|
| Source lock record: commit, file sizes, SHA-256, environment | 1.1 |
| Table and column inventory: rows, columns, types, footer null counts, column sizes | 1.1 |
| Task facts: rows per split, seed timestamps, key uniqueness, train/val label rate | 1.2 |
| PK / FK / cardinality / time-range report and coded-value lists | 1.3 |
| Label reproduction result and horizon evidence | 1.4 |
| Verified ERD + data dictionary v0 (`data_dictionary_template.csv` columns) | updated after 1.1–1.3 |
| ADRs for every decision taken | as they happen |

## 6. Exit gate
Phase 1 is done when all of these are true:
- [ ] Remote files match the pinned commit (sizes and SHA-256).
- [ ] Every table has a written grain statement, exact row count and column list.
- [ ] Every PK is checked for nulls and duplicates; every FK for nulls, orphans and fan-out.
- [ ] Every time column has a known type, timezone handling, min and max.
- [ ] The task's entity, seed times, horizon, split sizes and train/val label rate are known from data.
- [ ] The horizon question (91 days vs 2 years) is closed with evidence and an ADR shared with E-A.
- [ ] Every row of `verification_register.md` is VERIFIED, FINDING, or DEFERRED with a reason.

## 7. Decisions at sign-off
Outcomes are recorded in `companion_log.md` (entry "Docs approved"): D1, D3 and D5 accepted; D2 is a working assumption until step 1.4; D4 is decided at step 1.3 with evidence from step 1.1.

Sign-off: ___________approved_________ (P) · Date: _____10-12-2026_____
