# Gate G0 · Phase 1 close (source and task lock)

**Status:** PROPOSED 2026-12-11. The evidence is complete; the gate closes when Pranjal approves PR-002 and PR-003 and the ADRs below. Exit criteria are the seven items of `PHASE_CONTRACT.md` §6.

| # | Exit criterion | Evidence | State |
|---|---|---|---|
| 1 | Remote files match the pinned commit (sizes and SHA-256) | 1.1b SRC-02 (metadata hashes of all 10 files) · 1.3a SRC-06: 11 files downloaded and hashed by us, equal | met |
| 2 | Every table has a written grain statement, exact row count and column list | rows: 1.1b footers and the 1.3a full scan (EXP-rows ×7); columns: 1.1b `column_inventory.csv`; grain: one row per `Id`, because KEY-01 shows `Id` unique and non-null in all 7 tables | met |
| 3 | Every PK checked for nulls and duplicates; every FK for nulls, orphans and fan-out | 1.3a KEY-01 ×7 · FK-01…04 ×22 · FAN-01 ×11 · `fk_integrity.csv`, `fanout.csv` | met |
| 4 | Every time column has a known type, timezone handling, min and max | 1.3a `source_keys.csv` (min, max, midnight and sub-microsecond counts for all 7) · ADR-0003 (naive, read as UTC) | met, ADR-0003 awaits approval |
| 5 | The task's entity, seed times, horizon, split sizes and train/val label rate are known from data | 1.2a (46 seeds, rows, 68,020 and 2,411 positives) · 1.3a (seeds regenerated, labels reproduced) | met |
| 6 | The horizon question is closed with evidence and an ADR shared with E-A | ADR-0001: evidence complete (exact reproduction, failing 730-day control); accepted on the E-P side; **confirmation by Aditya pending** | met on the E-P side, JOINT open |
| 7 | Every row of the verification register is VERIFIED, FINDING or DEFERRED with a reason | `docs/verification_register.md`: V01–V28, none OPEN | met |

**Result: Phase 1 passes on the E-P side.** Three items wait for a person, none for more evidence: Pranjal's approval of PR-002, PR-003 and ADR-0002…0004; Aditya's confirmation of ADR-0001; Aditya's reply on the JOINT items below.

## Facts handed to E-A (shared facts, not artefacts; contract §4)
| Fact | What E-A should do |
|---|---|
| S2: the Hugging Face files run to 2023-09-03; about 21% of every table is dated after the 2021-01-01 cutoff | Apply the cutoff on every read. RelBench's loader does by default; a direct Parquet read does not. |
| L2: the horizon is 91 days, proven | Correct the "two years" wording in CONTRACT.md §2.1 and the E-A spec §3 (contract v1.1). |
| K1: `Id` is a creation rank in all tables | Decide whether the raw `Id` may be a node input; E-P applies the entity-exists-at-t rule. |
| K3: the Community account (Id 0) is in the task population: 42 rows | JOINT-1: keep and flag, or exclude. |
| T5/T6: 1,626 task rows come from accounts created after their seed | JOINT-2: attribute-existence rule. |
| K5, K7: 96 dangling references after the cutoff; fan-out reaches 40,851 comments for one user | Edge construction treats a missing parent as no edge; sampling needs caps. |
| L3, T2: only bounty-start votes carry a voter; votes are dates only | Vote edges to users are almost empty; votes received on posts are the useful edges. |

## Cost of Phase 1 (O3, first numbers)
Landing 31 s, staging 21 s, publish and reload 21 s, integrity 10 s, labels 88 s: 2 min 54 s in total on a free Colab with 2 CPUs; staged data 34 MB; peak process memory 859 MB. Human effort is logged in the effort log (not started: to be filled from the session record).

## Decision on the working mode
Pranjal delegated authority on 2026-12-11 (`POLICIES.md`, "Current mode"). Asked at this gate: keep it for layer 3, or return to piece-by-piece?
