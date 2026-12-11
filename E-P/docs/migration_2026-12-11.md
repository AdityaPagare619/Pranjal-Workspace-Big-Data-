# Migration 2026-12-11: files re-filed into the phase / layer / step layout

**Why:** Pranjal asked for one fixed pattern for every phase, layer and step (`WORKFLOW.md`). 36 files moved. The move did not edit any of them: each file's SHA-256 was computed before and after, and all 36 match.

## Folder map
`P1` = `phases/phase_1_source_and_task_lock` · `S11` = `P1/layer_1_contract_and_source_lock/step_1_1_source_lock_and_inventory` · `S12` = `P1/layer_2_staging_and_first_profile/step_1_2_task_facts`

| Before | After | Files |
|---|---|---|
| `docs/phase1_mini_contract.md` | `P1/PHASE_CONTRACT.md` | 1 |
| `docs/pr/PR-001_step-1.1_source-lock-and-inventory.md` | `S11/PR-001_step-1.1_source-lock-and-inventory.md` | 1 |
| `notebooks/step_1_1_source_lock_and_inventory.ipynb` | `S11/step_1_1_source_lock_and_inventory.ipynb` | 1 |
| `runs/step_1_1/` (run 1.1b) | `S11/runs/run_1_1b/` | 9 |
| `OUTPUTS/step_1/` and `OUTPUTS/EXPERIMENT-1.ipynb` (run 1.1a) | `S11/runs/run_1_1a__audit_invalid/` | 10 |
| `reports/step_1_1/` | `S11/figures/` | 5 |
| `notebooks/step_1_2_task_facts.ipynb` | `S12/step_1_2_task_facts.ipynb` | 1 |
| `runs/step_1_2/` (run 1.2a) | `S12/runs/run_1_2a/` | 8 |

Removed because they were empty after the move: `docs/pr/`, `notebooks/`, `runs/`, `OUTPUTS/`, `reports/`.
Not moved: `configs/`, the living documents in `docs/`, `docs/adr/`, the console.

## What was edited, and what was not
- **Links updated** in living documents: `README.md` (rewritten for the new layout), `configs/dataset.yaml` (`verified_by_run`), `docs/pipeline.html` (fallback links), `docs/dashboard/data.js` (rewritten; all 35 links checked to resolve), `docs/dashboard/app.js` (figure paths), `docs/database_understanding.md` (status line), `docs/ep_objectives_positioning_v1.md` (one path), `S11/figures/README.md` (one path).
- **New files that belong to the pattern:** `WORKFLOW.md`, `S11/runs/RUN_LOG.md`, `S12/runs/RUN_LOG.md`, `S12/PR-002_step-1.2_task-facts.md`.
- **PR-001** (approved) got one location note under its title. Its body is unchanged, so the paths inside it describe the old layout.
- **`PHASE_CONTRACT.md`** is byte-identical to the approved file, sign-off line included.
- **Executed notebooks and run folders** were not touched. The notebooks' "unzip into `runs/step_1_x/`" lines describe the old layout. The next notebook version uses the new one.
- **`docs/companion_log.md`** keeps its old paths in old entries. The newest entry points here.

## Hashes of the moved files that are not run outputs
Run output files are listed with their hashes in each step's `runs/RUN_LOG.md`.

| New path | Bytes | SHA-256 |
|---|---|---|
| `P1/PHASE_CONTRACT.md` | 4,677 | `bcecd0ee8773b464a0f93e0b395e6d5812b1e5b870d74af9c2657dbcaf905e4a` |
| `S11/PR-001_step-1.1_source-lock-and-inventory.md` (before its location note) | 30,251 | `4957b0ea57bbeac124a1b1f428d9b364278be0d4c86aed5fd88ed7c64c0bc98c` |
| `S11/step_1_1_source_lock_and_inventory.ipynb` | 27,138 | `07f39ef5511ee87752bf7196cb4fa04be865ce6f08504486742f68bd686a0576` |
| `S11/figures/fig_01_erd_verified.svg` | 18,508 | `c87c2f312eb7ee7d0b2e1e7d2172448735a82ccff4be7dd968ca0f1e61c1ec1b` |
| `S11/figures/fig_02_null_profile.svg` | 9,034 | `caeba18bdd1e9ebd11942853a70ba28aa3d775c012519ede1aa806328e952841` |
| `S11/figures/fig_03_storage_map.svg` | 4,798 | `4cf08ed3a9973f20a07dc1f50211c9c0a4a04b67bb80fd3706ffd46557abb33d` |
| `S11/figures/fig_04_task_timeline.svg` | 5,699 | `4bbfc0ff2f5c0b0fe7d2bfc152c391956d54796f4187fef1422014a19f88f746` |
| `S11/figures/README.md` (before its link update) | 1,247 | `c9aef0a4c7f997ea1f0351e260ee5fda5fb7c759d9691e9cd1cafb95840c7137` |
| `S12/step_1_2_task_facts.ipynb` | 31,932 | `52ef35c42a2fbc393d12be6a3afa82e33cc7003052be13d5ca4611f36ee92b75` |

To undo: move each "After" path back to its "Before" path. Nothing was deleted except the five empty folders.

## Addendum 2026-12-11 (later): run 1.3a filed, one document removed
- `RDL/run_1_3a/` (returned from Colab, unzipped) moved to `S13/runs/run_1_3a/`, where `S13` = `P1/layer_2_staging_and_first_profile/step_1_3_stage_and_integrity`. Before the move all 16 output files were compared with the SHA-256 and size in the run's own `_SUCCESS.json`: 16 of 16 equal. `_SUCCESS.json` SHA-256: `ea4fc760240f0cd64282bd153a6784ecdb5fc959f7f22973103db0eaa5813e87`.
- `docs/colab_bootstrap.md` deleted: the bootstrap cells live in `step_1_3_stage_and_integrity.ipynb` (the verified version). Nothing else referenced it.
- `src/ep/{env,source,stage}.py` deleted earlier the same day: unrun drafts superseded by the code that ran in run 1.3a.

