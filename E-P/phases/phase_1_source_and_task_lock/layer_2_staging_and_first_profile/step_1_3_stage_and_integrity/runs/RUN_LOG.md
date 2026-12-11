# Step 1.3 · run log

Newest first. Step 1.3 is built in pieces, one cell at a time. A piece that is a single cell is logged here as it was reported; the full publish run with a manifest comes when the step's last piece lands.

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
