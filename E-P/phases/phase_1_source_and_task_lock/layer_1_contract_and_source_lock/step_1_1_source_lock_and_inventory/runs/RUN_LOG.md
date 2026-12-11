# Step 1.1 · run log

Newest first. Hashes were taken at intake on 2026-12-11. The runs' own manifests list no output hashes, so intake cannot prove the bytes equal what Colab wrote; from step 1.3 the manifest lists every output file with its SHA-256 (WORKFLOW.md §4).

## run_1_1b · VALID

| Field | Value |
|---|---|
| Ran | 2026-12-10 16:18:11 → 16:22:31 UTC (4 min 20 s) |
| Notebook | `step_1_1_source_lock_and_inventory.ipynb` (SHA-256 `07f39ef5…0a576`, the corrected version). The manifest records no notebook hash; the check IDs and outputs match this file. |
| Environment | Python 3.13.18 · DuckDB 1.3.2 · huggingface_hub 1.33.0 · pandas 2.2.3 · PyYAML 6.0.4 · authenticated · Linux 6.6.159. Not pinned; these were Colab's defaults that day. |
| Checks | 44 HARD, all pass · 23 CLAIM: 16 pass, 7 mismatch (every CLM-02 row: HYPOTHESIS.MD row counts) |
| Verdict | VALID. Reviewed in PR-001 (approved 2026-12-10). |
| Reproducibility | 7 of the 9 files are byte-identical to run 1.1a (same SHA-256 below). `checks.csv` and `_SUCCESS.json` differ, as they should: SRC-03 now passes unmodified. |
| Defects | The manifest has no notebook hash and no output-file list. |

| File | Bytes | SHA-256 |
|---|---|---|
| `_SUCCESS.json` | 545 | `4105b976fd80a9521acb48b549d8914c1c6523351f523535f24cb12d931b51c2` |
| `checks.csv` | 7,514 | `e03e955d9de09d62c0b9da7f892dccb9157fa88e69c57d2e2f886636149882b6` |
| `column_inventory.csv` | 3,596 | `d19d38683b62230afad2a2a5c8ccc5169caed9875b020bc0bb8de2ca91383a7e` |
| `file_checks.csv` | 1,929 | `4609a8e6e02150a126b3f343e7704645760254ab2e9421ba43e6263e479aaf05` |
| `kv_metadata.csv` | 321 | `9ec081e8df506fa6be612cd6a8a7e816f9a1e8896925b92dd8213115db94e0d5` |
| `stats_database_rel_stack.csv` | 490 | `e95477a246a85377006780ae25b74194c3332974e5455c4487a4b02f283b8b05` |
| `stats_task_user_engagement.csv` | 530 | `2c21f15578892d5227de9addc92b19886c5a430990ee91096ea2bc4b32760c35` |
| `table_inventory.csv` | 998 | `f640b753fc341160ca978c3d0107e25aed15d4a25d8b3894bf1b9eb977b03365` |
| `task_inventory.csv` | 462 | `b28d4b488ff464f3a87515c1e79182ebd776c63a834333cce5a7af9b59134aa5` |

## run_1_1a__audit_invalid · INVALID (kept as evidence)

| Field | Value |
|---|---|
| Ran | 2026-12-10 15:50:09 → 15:53:50 UTC (3 min 41 s) |
| Notebook | `EXPERIMENT-1.ipynb` in this folder: the Colab copy with its outputs, 535,832 bytes |
| Environment | as run 1.1b |
| Checks | 42 HARD pass · 25 CLAIM: 16 pass, 9 mismatch |
| Verdict | INVALID. Our expected manifest hashes were computed from a Windows CRLF checkout, so SRC-03 failed. The two SRC-03 checks were then relabelled from HARD to CLAIM inside the run, which let `_SUCCESS.json` be written. Superseded by run 1.1b. |
| Root cause | Ours: `core.autocrlf=true` rewrote LF to CRLF. Fixed in `configs/dataset.yaml` and the notebook (PR-001 §9). |
| Secrets | Scanned 2026-12-11: this folder holds no token. |

| File | Bytes | SHA-256 |
|---|---|---|
| `_SUCCESS.json` | 545 | `337ec59253ebb0830a5c69f778f76b7ca1f0ea3156aba4df73b6a78bb6ce138e` |
| `checks.csv` | 7,058 | `065f3c57b9e2a64f40fab05ec6882e619d81a54b97b433f4db88688af6622c41` |
| `EXPERIMENT-1.ipynb` | 535,832 | `49346add51a60ce22368203b0223ccbcb7ce69e7b4d55d97f4adfebfef3edb6c` |
| the 7 facts files | — | identical to run 1.1b, see above |
