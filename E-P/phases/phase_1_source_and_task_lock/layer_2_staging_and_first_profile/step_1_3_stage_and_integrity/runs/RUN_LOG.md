# Step 1.3 · run log

Newest first. Step 1.3 is built in pieces, one cell at a time. A piece that is a single cell is logged here as it was reported; the full publish run with a manifest comes when the step's last piece lands.

## Piece 2 · staged snapshot, structure layer · PASS 56/56, one prediction refuted (2026-12-11)

| Field | Value |
|---|---|
| What | Project the 33 structural columns of the 7 tables, keep rows dated up to 2021-01-01, write Parquet (ZSTD), then prove staging = source projection. Task files staged too (test as its two key columns, read remotely). |
| Result (as pasted by Pranjal) | 56 checks, all PASS: 4 digest calibration, 6 per table (key unique · accounting identity · row count · types · content digest · last time), 3 per task file, D3-02. Staged tables 34.3 MB, task files 1.49 MB. |
| Kept / after the cutoff (source rows) | users 255,360 / 78,424 · posts 333,893 / 82,020 · comments 623,967 / 170,630 · votes 1,317,876 / 355,960 · badges 463,463 / 127,370 · postLinks 77,337 / 26,632 · postHistory 1,175,368 / 311,518 |
| Staged total | **4,247,264 rows = the row count the RelBench paper reports for rel-stack** (independent confirmation of the cutoff) |
| Prediction written before the run | 2–4% of rows dropped, 60–110 MB. **Refuted.** Observed 19.7–25.6% dropped (users 23.5%), 34.3 MB. Cause: I assumed the data ended near April 2021; the per-year table shows rows through 2023. Size: ZSTD compresses better than the source encoding. |
| Reconciliation | Rows per year in 2021–2023 equal the dropped count exactly for 6 tables; votes differ by 364 = votes dated 2021-01-01 00:00:00, kept by `<=` (verified by hand from the pasted tables). |
| First / last time | posts, comments, postHistory, votes start 2009-02-02; **users and badges start 2010-07-19** (F25). Votes: first and last are exactly midnight (F26). |
| Verdict | VALID. The staging is faithful. It says nothing yet about keys, joins or labels (run 1.3a). |
| Not seen by the companion | Nothing: the whole printed output was pasted. The run folder does not exist (single cell, no manifest). The staged files lived in `/content/stage` and are gone with the session; run 1.3a rebuilds them and publishes `v1` to Drive. |

## Piece 1 · raw landing · PASS (2026-12-11)

| Field | Value |
|---|---|
| What | Download 11 pinned files with `hf_hub_download` at commit `21d7284d…` into `/content/raw`; compare each size and SHA-256 with `configs/dataset.yaml`. |
| Files | 7 tables, `train`, `val`, `rel-stack/manifest.yaml`, `user-engagement/manifest.yaml`. `test.parquet` was deliberately not landed (R7). |
| Result (as reported by Pranjal) | `files: 11 · all pass: True · total bytes: 1,047,713,200 · download 15s · hashing 6s` |
| Expected, written before the run | 11 PASS · total 1,047,713,200 bytes (tables 1,043,682,616) |
| Match | Yes. Total bytes equal the pinned sum exactly. |
| Runtime | Python 3.13.18 · DuckDB 1.3.2 · huggingface_hub 1.33.0 · 2 CPUs · RAM 12.7 GB (11.2 available) · 107.6 GB disk free · `SUM` of INTEGER = HUGEINT · DuckDB TimeZone UTC |
| Not seen by the companion | The 11 per-file lines (per-file seconds). PASS already means each file equals its pinned size and SHA-256, so no hash information is missing. |
| Not stored | `/content/raw/_landing.json` lives only in Colab and is gone after the session. |
| Verdict | VALID. This closes the gap that the table files were trusted through Hugging Face's reported hash. We have now hashed the real bytes. |
| Cost | 21 s for 1.05 GB. Re-landing per session is cheap, so raw data is not persisted. |
