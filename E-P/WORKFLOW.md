# E-P workflow standard v1

**Status:** PROPOSED 2026-12-11, waiting for Pranjal's approval. Steps 1.1 and 1.2 were re-filed into this layout on 2026-12-11 (`docs/migration_2026-12-11.md`).
**Owner:** Pranjal (E-P) · **Prepared by:** E-P companion · **Changes:** only through a new version of this file, noted in `docs/companion_log.md`.

This file is the pattern. Every phase, layer and step produces the same documents, in the same places, in the same order. A reviewer who has read this page can find any fact, trace any number to the run that produced it, and see what is still open.

## 1. Three levels

| Level | What it is | Its documents | Done when |
|---|---|---|---|
| Phase | A group of layers that ends at a gate (G0–G4, kit playbook 07 §10) | `PHASE_CONTRACT.md` (the mini contract), then `GATE_G<n>.md` (the gate PR) | the gate PR is approved |
| Layer | One of the eight engineering layers | `LAYER_STUDY.md`: the research and study behind the layer | all its steps are done |
| Step | One question (or a few that share inputs), answered by one notebook run on Colab | notebook (its first cell is the brief) → `runs/` → `PR-<nnn>_…md` | its PR is approved |

### Phase map
Phase 1 is approved. Phases 2–5 are a proposal. Each one gets its contract, and its final shape, when it starts.

| Phase | Layers | Gate | The gate asks | Status |
|---|---|---|---|---|
| 1 Source and task lock | 1 Contract & source lock · 2 Staging & first profile | G0 | Are source, task version, licence and splits locked? | in progress |
| 2 Integrity and quality | 3 Schema & quality | G1 | Are schema, grain, keys and cardinality verified? | proposed |
| 3 Analytics and features | 4 EDA & analytics · 5 Time-safe SQL features | G2 | Are the feature rows and the strict time policy verified? | proposed |
| 4 Models and errors | 6 Model ladder · 7 Error analysis | G3 | Do the ladder, validation-only tuning and the common evaluator pass? | proposed |
| 5 Benchmarks and cost | 8 Benchmarks & effort | G4 | Are performance, effort, reuse and limitations reported? | proposed |

## 2. Folder layout

```text
E-P-conventional-benchmark/
├── README.md                          front door: what this is, where we are, where things live
├── WORKFLOW.md                        this standard
├── configs/dataset.yaml               pinned source: commit, sizes, SHA-256
├── docs/                              cross-cutting, living documents (one home per fact)
│   ├── pipeline.html                  the console; its content is dashboard/data.js
│   ├── ep_objectives_positioning_v1.md
│   ├── database_understanding.md      the dossier: what is true about the database
│   ├── data_dictionary_v0.csv         one row per column
│   ├── verification_register.md       every claim we test, and its status
│   ├── companion_log.md               reasoning, doubts and proposals, newest first
│   ├── migration_<date>.md            every file move, with hashes before and after
│   └── adr/                           decisions as 10-line ADRs
├── phases/
│   └── phase_<n>_<name>/
│       ├── PHASE_CONTRACT.md
│       ├── GATE_G<n>.md               written when the phase closes
│       └── layer_<n>_<name>/
│           ├── LAYER_STUDY.md
│           └── step_<p>_<n>_<name>/
│               ├── step_<p>_<n>_<name>[_v<k>].ipynb
│               ├── runs/
│               │   ├── RUN_LOG.md
│               │   └── run_<p>_<n><letter>[__<note>]/    exactly as returned from Colab
│               ├── figures/           figures drawn for the PR (run figures stay inside their run)
│               └── PR-<nnn>_step-<p>.<n>_<name>.md
└── sql/ · src/ · tests/               reusable code, kit layout (E-P_Project_Tree.md), created with the first reusable query
```

Rules:
- **One home per fact.** Step documents link to `docs/`. They do not copy its tables.
- **Names.** Folders are lowercase snake_case. Pattern documents are UPPERCASE: `PHASE_CONTRACT.md`, `LAYER_STUDY.md`, `RUN_LOG.md`, `GATE_G<n>.md`.
- **Run ids.** `<phase>.<step><letter>`: 1.2a is the first run of step 1.2, 1.2b the second. The folder is `run_1_2a`. An invalid run keeps its folder and gets a suffix, e.g. `run_1_1a__audit_invalid`.
- **Notebook versions.** A notebook that has run is never edited. A change is a new file `…_v2.ipynb` and a new run letter.
- **Shared code.** Logic used by more than one step moves to `sql/`, `src/` or `tests/`, and notebooks import it.

## 3. Step lifecycle

| # | Stage | Who | Produces | Moves on when |
|---|---|---|---|---|
| 1 | Notebook | companion | Cell 0 is the brief: question, why now, exact reads, never-reads, expectations written before the run, checks, outputs, done-when. Then one config cell, an environment probe (§5), checks through `check()`, and the publish cell last. | Pranjal has read it and says "run" |
| 2 | Run | Pranjal, on Colab | a zip of the outputs | the zip is on the laptop |
| 3 | Intake | companion | the zip unpacked unchanged into `runs/run_<id>/`; a `RUN_LOG.md` entry with every file's SHA-256, checked against the manifest | hashes recorded |
| 4 | Review | companion, then both of us | verdict in `RUN_LOG.md` (VALID / INVALID / SUPERSEDED), defects, findings; discussion in chat | we agree on what the run shows |
| 5 | PR | companion | `PR-<nnn>_…md`: every fact, finding, decision and limitation, each with its evidence | Pranjal approves |
| 6 | Close | companion | living documents and console updated (§8) | the step is DONE and the next notebook starts |

One step at a time. A step does not start before the previous step's PR is approved. A layer does not start before the previous layer's steps are done.

## 4. Run outputs: the output contract

Every run folder holds:

| File | Content |
|---|---|
| `_SUCCESS.json` or `_FAILED.json` | run manifest: step, notebook file and version, repo and revision, environment (§5), inputs (hashed files, projected columns), start and finish in UTC, check counts, every output file with bytes and SHA-256 |
| `checks.csv` | one row per check: `check_id, kind, description, expected, observed, status, evidence` |
| `<table>.csv` | the result tables |
| `_columns.csv` | one row per output column: `file, column, type, unit, definition, null_means` |
| `figures/*.svg` | figures drawn from the run's own tables, each with a source line |

Formatting rules (each one comes from a defect in run 1.2a, see that step's `RUN_LOG.md`):
1. **Counts are integers.** Cast in SQL (`CAST(SUM(x) AS BIGINT)`). `68020.0` is a defect.
2. **Not measured is NULL, never 0.** A 0 means "measured, and zero". A value that was not computed (test labels, a first seed with no predecessor) is an empty cell.
3. **Every NULL has a written meaning** in `_columns.csv` (`null_means`).
4. **Rates travel with their numerator and denominator.** Rates carry 6 decimals, percentages 3.
5. **Dates and times.** Seeds as `YYYY-MM-DD`; timestamps in ISO 8601, naive (as stored, no time zone).
6. **Expected and observed share one format**, so a reader can compare them by eye.
7. **Rows are sorted by their key**, so two runs of the same notebook write identical files.
8. **Nothing is edited after the run.**

## 5. Colab: the environment of record

Every number we publish is produced on Colab, so code is designed for how data behaves there. The laptop's Python, pandas and Excel are not the reference: Excel, for one, reformats large integers, dates and empty cells when it opens a CSV.

| Topic | What happens on Colab | Our rule |
|---|---|---|
| Versions | The image changes without notice. | Pin `duckdb` and `huggingface_hub` (proposal P2). Record Python, pandas, pyarrow, CPU count, RAM and free disk in the manifest. |
| DuckDB → pandas | `SUM` of an integer column is a 128-bit HUGEINT and arrives in pandas as float64. A NULL in an integer column can turn it into floats. | Cast in SQL. Write result files with DuckDB `COPY … TO`, so pandas never decides a type. pandas is for display and plots only. |
| CSV | Text without types. | CSV only for small human-readable tables. Parquet for anything another step reads. Every file is described in `_columns.csv`. |
| Time | The machine clock is UTC. Every source time is a naive TIMESTAMP_NS. | Keep times naive and never cast to TIMESTAMPTZ. Compare with literals of the same type. Write seeds as dates. |
| Storage | `/content` is wiped when the runtime ends. Remote reads re-stream from Hugging Face in every session. | Stage once to Google Drive with a hash manifest. Verify the hashes at the start of every run. |
| Memory | The free tier has roughly 12 GB of RAM. | Keep wide tables in DuckDB and Parquet. Convert to numpy (float32) only to train. Record peak RAM. |
| Determinism | Parallel aggregation returns rows in any order. Float sums can differ in the last digits across thread counts. | `ORDER BY` the key before every write. Use integer arithmetic for counts. Record the thread count. |
| Sessions | Colab disconnects idle or very long sessions. | Each run fits in one session. A run that stops early never writes `_SUCCESS.json`. |

**Environment probe.** Every notebook's first code cell after the config asserts the behaviours we rely on: package versions, `typeof(SUM(1::INTEGER))`, the DuckDB `TimeZone` setting, CPU count, free RAM and free disk. It writes them into the manifest. A changed behaviour stops the run before any data is read.

## 6. Checks

- **ID:** `<FAMILY>-<nn>[/<scope>]`. HARD checks use a subject family: `SRC` source bytes · `SCH` schema · `KEY` primary keys · `FK` foreign keys · `TIM` time · `TSK` task files · `LBL` labels · `FIG` figures · `ENV` environment · `D3` test-label guard. CLAIM checks use `CLM`.
- **An ID keeps its meaning forever.** A new or changed check gets a new ID.
- **HARD** = a contract invariant that our own work depends on. One failure means nothing publishes (`__FAILED`).
- **CLAIM** = a statement from a document, a paper or upstream code. A mismatch becomes a finding and does not block. The check uses the claim's own definition, read from its source before the check is written (lesson from CLM-17).
- Expected values are written in the notebook's brief before the run. A check is never relabelled, loosened or deleted after a run: we fix the cause and re-run.
- **Evidence classes** (kit README): published research · upstream implementation · project hypothesis · E-P project result · limitation. Every claim in a PR carries one.

## 7. Required sections of each document

| Document | Sections, in this order |
|---|---|
| `PHASE_CONTRACT.md` | why the phase exists · pinned inputs · goals (ID → step) · rules · deliverables · exit gate (checklist) · decisions at sign-off · sign-off line |
| `LAYER_STUDY.md` | purpose of the layer · questions and the steps that answer them · concepts · already established (source, class) · method choices and why · pitfalls and lessons · what the layer still owes · sources |
| Notebook cell 0 (the brief) | question · why now · inputs (files, columns, how read) · never reads · expectations written before the run · checks (ID, kind, expected) · outputs · cost · done when · feeds |
| `RUN_LOG.md` | one entry per run, newest first: id, UTC times, notebook file and SHA-256, environment, input verification, check summary, verdict, defects, output files with SHA-256 |
| `PR-<nnn>_…md` | summary · files changed · evidence (runs, checks) · facts established · findings · anomalies · decisions needed · limitations · next · approval line |
| ADR in `docs/adr/` | the 10-line template |

## 8. Keeping everything up to date

**One source for status.** `docs/dashboard/data.js` holds the brief, progress, log, open decisions, steps, findings, runs and documents. `STATUS.html` and `docs/pipeline.html` both render it, so status is edited in one place. Facts live in one place each: constraints in `docs/constraints.md`, verdicts in `docs/verification_register.md`, expected values in `configs/expectations.yaml`, rules in `configs/quality_rules.yaml`.

| When this happens | Update |
|---|---|
| a notebook is approved to run | `data.js`: step status |
| a run comes back | file it under `runs/run_<id>/` and check every file against the manifest hashes; `RUN_LOG.md` entry; `data.js`: runs, log |
| a review finds something | `RUN_LOG.md` verdict; `data.js`: findings and log; `constraints.md` and the register rows the run settled; `expectations.yaml` for any fact later runs must re-assert |
| a PR is approved | PR status line; `data_dictionary`; `database_understanding.md`; `data.js` (step done, figures, tables) |
| a decision is taken | an ADR in `docs/adr/`; `data.js`: decisions |
| a file moves | `docs/migration_<date>.md` with hashes; every link in living documents (a link check runs against `data.js`) |

`docs/companion_log.md` is frozen at 2026-12-11. Reasoning now lives in `LAYER_STUDY.md`, the PRs and the ADRs.

## 9. What never changes after the fact

- An executed notebook and its run folder are evidence. They are not edited, renamed inside, or re-zipped.
- An approved document keeps its content. A correction is a new entry: an addendum to the PR, a superseding ADR, a new log entry. A one-line note that only points to a new location is allowed.
