# E-P Conventional Benchmark — rel-stack / user-engagement

E-P's half of the ZFRDL project: the conventional SQL + tabular-ML route, built on the same pinned RelBench v1 `rel-stack` snapshot that E-A uses. This repo contains E-P work only.

## How we work

| Where | What happens there |
|---|---|
| This laptop | Docs, reasoning, SQL and notebook code are written here. No data is processed here and no dataset files are downloaded. |
| Google Colab | The environment of record: every notebook runs there (WORKFLOW.md §5). You run it and download its small output zip. |
| Hugging Face | Read-only source, always read at the pinned commit (never `main`). |
| `phases/…/step_…/runs/run_<id>/` | You unzip each run's outputs here. We review them before the step closes. |

**Start here:** `WORKFLOW.md` (the pattern every phase, layer and step follows), then `docs/pipeline.html` in a browser (the console: status, reasoning, data, decisions).

The loop for every step:

```
I write the notebook (its first cell is the brief) → you read it, then run it on Colab → outputs go into the step's runs/
→ I log and review the run → we discuss → the step closes with a PR in the step folder → you approve → next step
```

## Where we are

```
[1 Contract & source lock] → [2 Staging] → [3 Schema/Quality] → [4 EDA] → [5 Time-safe SQL features] → [6 Model ladder] → [7 Error analysis] → [8 Benchmarks]
 └──────────── Phase 1 ────────────┘
                      ▲ we are here
```

| Phase 1 step | Question it answers | Status |
|---|---|---|
| 1.1 Source lock + inventory | Are the remote files exactly our pinned commit? Tables, rows, columns, types, keys? | DONE · PR-001 approved |
| 1.2 Task file facts | What is one task row? Seeds, population flow, key uniqueness, label rate (train/val), #402 size | run 1.2a VALID (23/23 HARD) · PR-002 waiting for approval |
| 1.3 Stage, integrity, label reproduction | PKs, FKs, fan-out, time ranges, codes; do the manifest SQL and 91 days reproduce the labels? | proposed: one run that also absorbs 1.4 (PR-002 §10) |
| Gate G0 | Exit checklist in `phases/phase_1_source_and_task_lock/PHASE_CONTRACT.md` | not started |

## Layout

```
E-P-conventional-benchmark/
├── README.md                    this file
├── WORKFLOW.md                  the pattern: phases → layers → steps, documents, output contract, Colab rules (PROPOSED)
├── configs/dataset.yaml         pinned commit + expected sizes and SHA-256 (verified by run 1.1b)
├── docs/                        living, cross-cutting documents
│   ├── pipeline.html            the console (content in dashboard/data.js)
│   ├── ep_objectives_positioning_v1.md · database_understanding.md · data_dictionary_v0.csv
│   ├── verification_register.md · companion_log.md · migration_2026-12-11.md
│   └── adr/                     0000 template · 0001 horizon = 91 days (JOINT, proposed)
└── phases/
    └── phase_1_source_and_task_lock/
        ├── PHASE_CONTRACT.md    the Phase 1 mini contract (APPROVED 2026-12-10)
        ├── layer_1_contract_and_source_lock/
        │   └── step_1_1_source_lock_and_inventory/
        │       ├── step_1_1_source_lock_and_inventory.ipynb
        │       ├── runs/        RUN_LOG.md · run_1_1b (valid) · run_1_1a__audit_invalid (evidence)
        │       ├── figures/     ER diagram, null profile, storage map, task timeline
        │       └── PR-001_step-1.1_source-lock-and-inventory.md
        └── layer_2_staging_and_first_profile/
            └── step_1_2_task_facts/
                ├── step_1_2_task_facts.ipynb
                ├── runs/        RUN_LOG.md · run_1_2a (valid; figures inside)
                └── PR-002_step-1.2_task-facts.md
```

`sql/`, `src/` and `tests/` follow the kit layout (`Docs/E-P/E-P_Documentation_Kit/E-P_Project_Tree.md`) and appear with the first reusable query (proposed: step 1.3).

## Rules we hold ourselves to

1. One layer at a time. A layer is done only when its audit passes.
2. Reality beats docs. Every claim gets checked against the data and logged in `docs/verification_register.md`.
3. Every real decision gets a 10-line ADR (`docs/adr/`).
4. No cleaning without a finding that justifies it and a downstream need.
5. Write → audit → publish. A notebook publishes outputs only when every hard check passes.
6. Test labels are never read. From `test.parquet` we use only `OwnerUserId` and `timestamp`.
7. Secrets stay in `.env` (laptop) and Colab Secrets. Never in notebooks, outputs, chat or git.
