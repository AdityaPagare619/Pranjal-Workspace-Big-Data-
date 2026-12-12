# E-P Conventional Benchmark — rel-stack / user-engagement

E-P's half of the ZFRDL project: the conventional SQL + tabular-ML route, built on the same pinned RelBench v1 `rel-stack` snapshot that E-A uses. This repo contains E-P work only.

## How we work

| Where | What happens there |
|---|---|
| This laptop | Docs, reasoning, SQL and notebook code are written here. No data is processed here and no dataset files are downloaded. |
| Google Colab | The environment of record: every notebook runs there (WORKFLOW.md §5). You run it and download its small output zip. |
| Hugging Face | Read-only source, always read at the pinned commit (never `main`). |
| `phases/…/step_…/runs/run_<id>/` | You unzip each run's outputs here. We review them before the step closes. |

**Start here:** `STATUS.html` in a browser (status and log), then `WORKFLOW.md` (the pattern every phase, layer and step follows) and `docs/constraints.md` (what we know). `docs/pipeline.html` is the console: data, decisions, evidence.

The loop for every step:

```
I write the notebook (its first cell is the brief) → you read it, then run it on Colab → outputs go into the step's runs/
→ I log and review the run → we discuss → the step closes with a PR in the step folder → you approve → next step
```

## Where we are

The live position, progress bar, log and open decisions are in **`STATUS.html`** (open it in a browser). It renders `docs/dashboard/data.js`, so it is never out of date with the console. Short version: Phase 1 (lock and stage) passes on the E-P side, runs 1.1b, 1.2a and 1.3a are valid, the label is reproduced exactly. Notebooks for layers 3 to 7 are written but have not run on real data. Everything we know that constrains the work is in `docs/constraints.md`.

## Layout
```
E-P-conventional-benchmark/
├── STATUS.html            live status, progress and log (renders docs/dashboard/data.js)
├── README.md · WORKFLOW.md · LIFECYCLE.md · RULES.md · POLICIES.md
├── configs/               dataset.yaml (the pin) · expectations.yaml (facts every run re-asserts) · quality_rules.yaml (draft)
├── src/ep/                the pipeline package: audit (write-audit-publish) · store (versioned store) · integrity · labels · quality · features · models · selftest
├── sql/                   SQL files (integrity/, task/, features/events.sql), each with its column definitions in its header
├── docs/
│   ├── constraints.md     every constraint known so far, with evidence and rule
│   ├── pipeline.html      the console: data, decisions, evidence (renders dashboard/data.js)
│   ├── database_understanding.md · data_dictionary_v0.csv · verification_register.md · ep_objectives_positioning_v1.md
│   ├── adr/               0001 horizon · 0002 version pins · 0003 time convention · 0004 staged snapshot
│   └── companion_log.md · migration_2026-12-11.md      (history, frozen)
└── phases/
    ├── phase_1_source_and_task_lock/        PHASE_CONTRACT.md · GATE_G0.md
    │   ├── layer_1_contract_and_source_lock/step_1_1_…/      notebook · runs/ · figures/ · PR-001
    │   └── layer_2_staging_and_first_profile/                LAYER_STUDY.md
    │       ├── step_1_2_task_facts/                           notebook · runs/run_1_2a · PR-002
    │       └── step_1_3_stage_and_integrity/                  notebook · runs/run_1_3a · PR-003
    ├── phase_2_integrity_and_quality/       PHASE_CONTRACT.md (proposed)
    │   └── layer_3_schema_and_quality/      LAYER_STUDY.md · step_2_1_quality_profile/ (notebook 2.1)
    ├── phase_3_analytics_and_features/
    │   ├── layer_5_time_safe_features/step_3_1_features_v1/     notebook 3.1
    │   └── layer_4_eda_and_analytics/step_3_2_activity_eda/     notebook 3.2
    └── phase_4_models_and_errors/
        ├── layer_6_model_ladder/step_4_1_model_ladder/          notebook 4.1
        └── layer_7_error_analysis/step_4_2_error_analysis/      notebook 4.2
```

## How to run the next steps
Order matters, each notebook reads what the one before wrote to the store: **2.1 → 3.1 → 3.2 → 4.1 → 4.2**. Open each from GitHub in Colab, then Runtime → Run all:
`https://colab.research.google.com/github/AdityaPagare619/Pranjal-Workspace-Big-Data-/blob/main/E-P/<path to the notebook>`

| Notebook | Reads | Writes | Time (my guess) |
|---|---|---|---|
| 2.1 quality profile | staging v1 | run zip | 2 to 4 min |
| 3.1 features v1 | staging v1 | `features/v1` | 5 to 10 min |
| 3.2 activity EDA | features v1 | run zip | 3 to 6 min |
| 4.1 model ladder | features v1 | `models/v1`, run zip | 15 to 30 min |
| 4.2 error analysis | features v1, models v1 | run zip | 3 to 6 min |

**Colab or Kaggle.** The notebooks detect the platform. On Colab the store is Drive `zfrdl-ep/` and the token is the Colab Secret `HF_TOKEN`. On Kaggle (use it if Colab runs short of compute), attach the folder `zfrdl-ep` (it must contain `staging/v1`) as a dataset, turn Internet on, add the Kaggle Secret `HF_TOKEN`, and read the run zip from the Output tab.

**Bring back** the run zip and the printed CLAIM mismatches. A HARD failure stops the run on purpose: send the lines above it and do not patch. Each run is reviewed, its manifest hashes checked and filed under `runs/` before the step is called done.
Colab opens the evidence notebook straight from GitHub; it clones this folder, so the code that ran is the code at the commit recorded in the run's manifest. `tests/` and `features/` appear with layer 5.

## Rules we hold ourselves to

1. One layer at a time. A layer is done only when its audit passes.
2. Reality beats docs. Every claim gets checked against the data and logged in `docs/verification_register.md`.
3. Every real decision gets a 10-line ADR (`docs/adr/`).
4. No cleaning without a finding that justifies it and a downstream need.
5. Write → audit → publish. A notebook publishes outputs only when every hard check passes.
6. Test labels are never read. From `test.parquet` we use only `OwnerUserId` and `timestamp`.
7. Secrets stay in `.env` (laptop) and Colab Secrets. Never in notebooks, outputs, chat or git.
