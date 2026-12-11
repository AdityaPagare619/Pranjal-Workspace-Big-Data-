# Step 1.2 · run log

Newest first. Hashes were taken at intake on 2026-12-11. The run manifest lists no output hashes (fixed from step 1.3, WORKFLOW.md §4).

## run_1_2a · VALID, with output-format defects

| Field | Value |
|---|---|
| Ran | 2026-12-10 18:23:06 → 18:24:35 UTC (1 min 29 s) |
| Notebook | `step_1_2_task_facts.ipynb` (SHA-256 `52ef35c4…5b241`). The manifest records no notebook hash; the check IDs, file names and `PIN_VERSIONS=True` match this file. |
| Environment | Python 3.13.18 · DuckDB 1.3.2 and huggingface_hub 1.33.0 (pinned) · pandas 2.2.3 · matplotlib 3.10.0 · authenticated · Linux 6.6.159 |
| Inputs | train and val downloaded, size and SHA-256 verified (SRC-05). Remote column projection at the pinned commit: test `OwnerUserId, timestamp`; users `Id, CreationDate`. The test label was never selected (D3-01). |
| Checks | 23 HARD, all pass · 10 CLAIM: 9 pass, 1 mismatch (CLM-17) |
| Verdict | VALID. Every count reconciles (PR-002 §4). CLM-17 is a wrong expectation on our side, not a data problem (PR-002 §6). |

### Defects (the files stay as returned; the next notebook fixes the cause)

| ID | Where | What | Cause |
|---|---|---|---|
| OD-1 | `split_summary.csv`, `seeds.csv` · `positives` | counts written as decimals: `68020.0` | DuckDB's `SUM` of an INTEGER column returns a 128-bit integer (HUGEINT). pandas has no such type, so it arrives as float64. The test row's NULL forces float as well. |
| OD-2 | all CSVs | an empty cell has three meanings: not applicable (the first seed has no predecessor), withheld by rule D3 (test labels), or not measured. None is written down. | no column dictionary in the output contract |
| OD-3 | `seeds.csv` · first train seed | `new_users` empty, but all 6 users are new at the first seed. The figure code filled it in, so the CSV and fig_01 disagree on that cell. | fill applied only in the plotting code |
| OD-4 | `user_created_after_seed.csv` · `user_created_at_seed` | 0 in all splits, and it could hardly be anything else: seeds are midnights, and account times are full-precision (users.CreationDate stores about 9.8 bytes per row, run 1.1b). The check carries almost no information. | weak check design |
| OD-5 | `checks.csv` · TSK-07 | expected and observed use different formats (`1 seed, 2020-10-01` vs `1 seed(s), 2020-10-01 00:00:00`) | no format rule |
| OD-6 | `checks.csv` vs `seeds.csv` | seeds printed as timestamps in one file and as dates in the other | no format rule |

### Files

| File | Bytes | SHA-256 |
|---|---|---|
| `_SUCCESS.json` | 1,198 | `832ee791f7f378c5128a346a86011e7c820a153b349e6a0d1e53882e4cf5b241` |
| `checks.csv` | 2,976 | `c8409e25949026a80b622e5a92d9e9e7fa9bef969e8616dadc8247dc2ac9f7c3` |
| `overlap.csv` | 94 | `97cd0b39ced3cbfdad004b28dbedbbfdc75190a00dc4f124eed11c3f61f2e539` |
| `seeds.csv` | 2,735 | `73d10821696c3f4aab734b7e3e19c2fef961d7cde79751f63ed5081e3d73e4d9` |
| `split_summary.csv` | 316 | `ccc286b611253f9b5f153d63d2919292f8e772c03274dfd966ea48ec43ef9f32` |
| `user_created_after_seed.csv` | 107 | `8e9fe2a2c1a09c524f3f1bd4630aef2c6987d017c2d1e5dbe3f370ac2833ebec` |
| `figures/fig_01_population_per_seed.svg` | 31,819 | `1eaa90630f5b864ca41b4d9e506451aa551b8b45a874adbd566ca7081ea8b198` |
| `figures/fig_02_prevalence_per_seed.svg` | 20,293 | `7e0172bd9dc319231e07ea0e4d073ea55b72a7c2f8a68b2a3582a75cc8abd379` |
