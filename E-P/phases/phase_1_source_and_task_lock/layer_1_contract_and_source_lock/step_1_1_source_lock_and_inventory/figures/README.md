# Step 1.1 figures

All numbers come from `../runs/run_1_1b/` (run 1.1b: 44/44 HARD checks, facts byte-identical to run 1.1a) and from the pinned manifests. Open any figure in a browser and hover for counts.

| File | Shows | Source columns |
|---|---|---|
| `fig_01_erd_verified.svg` | ER diagram with verified row counts, FK null rates and optionality (solid = mandatory, dashed = optional) | `table_inventory.csv`, `column_inventory.csv` |
| `fig_02_null_profile.svg` | The 22 nullable columns, sorted, coloured by kind of null | `column_inventory.csv` (`null_count_footer`) |
| `fig_03_storage_map.svg` | Compressed bytes by column: text 92.4%, structured 7.6% | `column_inventory.csv` (`compressed_bytes`) |
| `fig_04_task_timeline.svg` | Seeds, 91-day label windows, split sizes, and what we may read | `manifest.yaml`, `task_inventory.csv`, `stats_*.csv` |

**Provenance note.** These four figures were drawn by hand from the run-1.1b values, because step 1.1 predates figure generation. From step 1.2 on, every notebook writes its own figures as part of its outputs, so figures are regenerated from data on each run.
The null "kind" colours follow PR-001 §4. Two kinds, "parent absent?" and "unexplained", are hypotheses tested in step 1.3.
