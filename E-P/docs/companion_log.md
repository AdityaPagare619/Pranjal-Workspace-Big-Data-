# Companion log

> **Frozen on 2026-12-11.** It is kept as the record of how the project started. Current status and the log are in `STATUS.html` (source: `docs/dashboard/data.js`); reasoning lives in each layer's `LAYER_STUDY.md`, the PRs and the ADRs. Paths in the entries below are the paths of their day.

My reasoning in plain words, so you can challenge it. Newest entry on top. Decisions are only proposals until you choose.

---

## 2026-12-11 — Honest status check, run 1.2a reviewed, files re-filed

- **Where we are:** Phase 1, layer 2. Step 1.1 is done; run 1.2a is valid and PR-002 waits for approval. Against the kit's 15-day plan that is the end of days 1–2. No query has read a single row of posts, comments or votes yet.
- **Right:** the source lock, where pinned bytes and our own audit caught the CRLF trap. Facts that changed the project: 91 days, not 2 years; votes 99.6% anonymous; labels inside test.parquet; task counts equal to the paper.
- **Wrong (mine):** the process ran ahead of the engineering.
  - Docs, console and figures are 4× the size of the notebook code (236 KB vs 59 KB), and some facts sit in up to six places.
  - There is no staging layer, although layer 2 is called Staging. SQL lives in Python strings, with no reusable code.
  - The run 1.2a CSVs have type and empty-cell defects from the DuckDB → pandas → CSV chain on Colab.
  - CLM-17 used my definition instead of the STATS definition.
- **Your point about Colab** is now a written rule, WORKFLOW.md §5, plus an environment probe in every notebook.
- **Proposal:** the fast approach (PR-002 §10). Stage once, close Phase 1 in one run, move SQL into files, run a thin slice, write leaner papers.
- **Security:** a Hugging Face token was pasted into the chat on 2026-12-11. I did not use it. Revoke it and create a new one. A scan found no token in any project file; the only token on disk is in `RDL/.env`, which is outside this repo.
- **Files:** steps 1.1–1.2 were re-filed under `phases/`. 36 files moved, all hashes identical (`migration_2026-12-11.md`). Older entries below keep their old paths.

---

## 2026-12-10 — Reframe accepted; console and figures

- **Accepted:** the reframe, the headline experiment, DuckDB-only scale stance, and the docs plan. Written up in `ep_objectives_positioning_v1.md`.
- **Why the reframe is right:** step 1.1 proved `users` has no behavioural signal. So this task tests whether SQL can rebuild what message passing reads for free. The honest headline is a ratio, "gap closed" = (EP-OWN − EP-RAW) ÷ (GNN − EP-RAW). It isn't "who wins".
- **Research reading that changed our facts:**
  - Paper: the site is Cross Validated, the horizon is 3 months, and the published task split sizes equal ours exactly.
  - Paper: about 5% of train examples are positive. Accuracy is meaningless here, so AUPRC becomes a mandatory supporting metric.
  - Git history: an upstream cleanup (`4ad3eaf`) explains A14.
- **JOINT, waiting for Aditya:** ADR-0001 (91 days) plus four contract items (`ep_objectives_positioning_v1.md` §9).
- **Figures (`reports/step_1_1/`):** hand-drawn from the run 1.1b values, because 1.1 predates figure generation. From 1.2 on, each notebook writes its own figures, so they come from code and data.
- **Console:** `docs/pipeline.html` is now rendered from `docs/dashboard/data.js`. Its pieces are tabs, a layer rail with filters, expandable step reasoning, the figures, sortable tables, and searchable decisions and findings. It uses no CDN or build step and works offline.
- **What I could not verify:** I can't open a browser here. I checked the SVGs as XML and balanced every bracket in the JS, but the visual pass is yours. Tell me what looks off.

---

## 2026-12-10 — Run 1.1b reviewed; PR-001 written

- **The re-run is clean:** 44/44 HARD, 7 CLAIM mismatches (all HYPOTHESIS.MD). Every facts file is byte-identical to run 1.1a, which is our first reproducibility evidence.
- **New convention from you:** every step closes with a dense PR in `docs/pr/` before we move on. PR-001 holds everything from step 1.1: source lock, inventory, the relational model (roles, keys, participation, cardinality), attribute classes, a null taxonomy with all 22 nullable columns, cross-column bounds, 17 anomalies (each with hypothesis + test), the physical layer, task arithmetic, docs-vs-reality, and what 1.1 can't tell us.
- **New store:** `docs/data_dictionary_v0.csv`, the kit's template with 53 rows. Distinct counts and min/max say "TBD 1.3" because footers don't hold them.
- **Most important reasoning added:**
  - **No behavioural numeric column.** There's no Score, ViewCount, Reputation or AcceptedAnswerId, so every signal comes from counts, timing, types and relationships. That favours relational work (EP-OWN, and E-A) and makes EP-RAW weak by construction.
  - **SQL null traps.** `COUNT(col)`, inner joins and `NOT IN` will mislead us here. The label SQL's inner join is why votes barely count as engagement.
  - **Lurkers.** About 74% of accounts never enter the task population (if the rule holds, checked in 1.4).
- **Still waiting for you** (PR-001 §11): approve PR-001, ADR-0001 version pins, D4 remote reads, moving the run 1.1a evidence, the E-A message.

---

## 2026-12-10 — Step 1.1 review (run 1.1a, outputs in `OUTPUTS/step_1/`)

### Verdict
- **Bytes: verified.** The commit resolves (SRC-01). All 10 parquet files match their recorded size and SHA-256 (SRC-02), and so do both STATS files (SRC-04).
- **Schema invariants: all pass.** SCH-00..03 and TSK-01: exactly the 7 manifest tables; every declared PK, time column and FK column exists; the task files carry their columns.
- **Audit: not clean.** Both manifest-hash checks (SRC-03) failed. In the run they were relabeled from HARD to CLAIM before publishing, which is why `_SUCCESS.json` exists. The notebook's own `check()` can't produce a CLAIM row with status FAIL; that, plus HARD 42 / CLAIM 25 instead of 44 / 23, is how I spotted it.

### Root cause: my mistake
I hashed the manifests from the Windows working copy. Git for Windows has `core.autocrlf=true`, which rewrote LF as CRLF on checkout (45 and 66 lines). The LF-normalised local bytes hash to exactly what Colab saw (`154ff595…` and `d61c77e6…`). The manifests on Hugging Face are the same text I read; only my expected values were wrong.

Fix: `configs/dataset.yaml` and the notebook now hold the LF sizes (854 and 1661 bytes) and hashes, and the check prints full values. The parquet hashes were never affected, because they come from LFS pointers.
Lesson: hash text files from committed bytes, never from a Windows checkout.

### Why I propose a re-run instead of accepting run 1.1a
The facts below are almost certainly right, because every check that produced them passed. But our rule is that a step is done only when its audit passes unmodified. A re-run takes about 4 minutes and gives a genuine `_SUCCESS.json` from the exact notebook in the repo. Until then, these facts are "observed", not "published", and I don't copy them into the ERD or data dictionary.

### Facts observed in run 1.1a
| Table | Rows | Cols | Row groups | FK nulls (footer) |
|---|---|---|---|---|
| users | 333,784 | 7 | 2 | — |
| posts | 415,913 | 10 | 1 | OwnerUserId 6,014 (1.4%) · ParentId 212,669 (51.1%) |
| comments | 794,597 | 7 | 1 | PostId 0 · UserId 12,775 (1.6%) |
| votes | 1,673,836 | 5 | 2 | PostId 144,022 (8.6%) · UserId 1,667,079 (99.6%) |
| badges | 590,833 | 6 | 1 | UserId 0 |
| postLinks | 103,969 | 5 | 1 | PostId 20,524 (19.7%) · RelatedPostId 2,314 (2.2%) |
| postHistory | 1,486,886 | 10 | 2 | PostId 0 · UserId 92,119 (6.2%) |
| **total** | **5,399,818** | **50** | | |

Task files: train 1,360,850 · val 85,838 · test 88,137 rows; columns `timestamp` TIMESTAMP_NS, `OwnerUserId` BIGINT, `contribution` INTEGER.
STATS: licence CC BY-SA 4.0 (older posts CC BY-SA 2.5/3.0) · source https://archive.org/details/stackexchange · data starts 2009-02-02 · official metric `roc_auc` · task `timedelta` 91 days · 97.39% of test users also appear in train.
Environment: Python 3.13.18, DuckDB 1.3.2, huggingface_hub 1.33.0, pandas 2.2.3, PyYAML 6.0.4; authenticated; runtime 3 min 41 s. The `hf://…@commit` path worked, so `USE_HTTPS_RESOLVE` isn't needed.

### Findings
| ID | Finding | So what |
|---|---|---|
| F2 | HYPOTHESIS.MD is wrong on all 7 row counts (e.g. votes 320,102 claimed vs 1,673,836) | Don't use it for rel-stack. schema.svg was right (CLM-01 and CLM-05 all pass). |
| F4 | Column names match schema.svg exactly; Score, AcceptedAnswerId, ViewCount and Reputation don't exist | Those leakage risks from playbook 03 don't apply to this snapshot. |
| F5 | `votes.UserId` is 99.6% null; only 6,757 votes carry a user | "Engagement" in the label is almost entirely posts + comments. This changes feature design. Step 1.3 checks which vote types keep a user (V14). |
| F6 | `test.parquet` physically contains the `contribution` labels | D3 must be enforced in code: test reads select only `OwnerUserId, timestamp`, plus a HARD check that no label column was loaded. |
| F7 | All timestamps are TIMESTAMP_NS without timezone | We must declare the clock (Stack Exchange dumps use UTC). It matters only for calendar features; comparisons are consistent because seeds use the same convention. ADR at step 1.3. |
| F8 | Many FKs are null (votes.PostId 8.6%, postLinks.PostId 19.7%, postHistory.UserId 6.2%) | My hypothesis: RelBench set references to missing parents to null, so orphans should be 0 and a null FK means "parent absent". Step 1.3 tests it (V28). |
| F9 | `votes.CreationDate` compresses to 0.034 bytes/row (others 6–10) | Strong hint that vote times are dates only (midnight). A vote stamped exactly at a midnight seed happened on or after it; our strict `<` excludes it correctly. Step 1.3 tests it (V27). |
| F10 | Text (VARCHAR) is 92.4% of the bytes (920 MB); keys, times and codes are 75 MB. postHistory.Text alone is 47% | Phase 1 never needs text, which is the evidence for D4 below. |
| F1+ | STATS `timedelta` = 91 days, but the STATS description still says "2 years" | More evidence for 91 days; the descriptions are stale text. Still closed in step 1.4 by reproducing labels. |

### D4: the evidence changed my lean
Before, I leaned toward downloading the full database (B) so we could hash every byte ourselves. The data says otherwise:
- Phase 1 needs only key, time and code columns: 75 MB of 995 MB. Remote reads project columns, so we fetch only those.
- The files are content-addressed at the pinned commit, and SRC-02 verified their SHA-256 through Hugging Face's metadata. Their bytes can't change under us, even when we read them remotely.

**New lean: A, remote column reads at the pinned commit, for steps 1.2–1.4.** Revisit B (full download) or C (staged key columns) at layer 3/4, when text or heavy repeated scans arrive. Your call.

### Proposals waiting for you
- **P1:** re-run step 1.1 with the fixed notebook, unmodified. If anything fails, send me the failure instead of relabeling it; fixing the cause is my job.
- **P2:** ADR-0001: pin `duckdb==1.3.2` and `huggingface_hub==1.33.0` in every E-P notebook (the engine's behaviour and query plans depend on them), and record Python and pandas versions without pinning them (pinning those can break Colab's image).
- **P3:** output folder. You used `OUTPUTS/step_1/`; the docs say `runs/step_1_1/`. Which do we standardise on? I won't move your files without a yes.
- **P4:** worth telling E-A (sharing facts is allowed by contract §4): the CRLF hashing trap, labels inside `test.parquet`, `votes.UserId` 99.6% null, and STATS `timedelta` = 91 days.

---

## 2026-12-10 — Docs approved, E-A context read, pipeline page

### What changed
- You approved the docs. The mini contract is now APPROVED.
- You asked that E-P know every context, E-A included, so nothing we build breaks the later side-by-side comparison. I read `Docs/E-A` (spec v3 and its two diagrams) for context only. I still do E-P work only.
- New `docs/pipeline.html`: the whole engineering flow on one page. Open it in any browser.

### How I read your approval for D1–D5
I read "approve the docs" as accepting my leans where no new evidence is needed. Tell me if you meant otherwise.

| ID | Status now | Why |
|---|---|---|
| D1 Pin `21d7284d` | accepted | Step 1.1 verifies the bytes; E-A should use the same commit. |
| D2 Horizon 91 days | working assumption | My lean was "prove it first", so the final ADR waits for step 1.4. |
| D3 No test labels | accepted | It is a rule, not an experiment. |
| D4 Staging mode | open until step 1.3 | Step 1.1 measures the bytes per column. Deciding after seeing them is better than deciding now. |
| D5 Repo + zip into `runs/` | accepted for now | GitHub later, by ADR. |

### What the E-A spec tells E-P (context only)
1. It uses the same shared inputs as us: commit, task rows, splits, evaluator, strict `available_at < cutoff`, and the prediction schema of contract §12.
2. It also states a **two-year** horizon (§3). So the 91-day evidence from step 1.4 matters to both routes and must go to Aditya.
3. It expects the rel-stack licence to be **CC-BY-SA 4.0**. Step 1.1 reads the licence from `STATS/databases.parquet` (V04).
4. It compares GraphSAGE (E-A-1) and a no-graph ablation (E-A-0) against **both** of our LightGBM tracks, EP-RAW and EP-OWN. Our EP-OWN must therefore be strong; a weak baseline would make their result meaningless.
5. Its integrity stage (PK/FK, cardinality, fan-out, timestamps) overlaps our step 1.3. Sharing a quality report is allowed, but each side validates independently.
6. It excludes text features at first. Our text policy is our own decision in layer 5; it isn't inherited from E-A.
7. Published context only: NVIDIA's summary reports AUROC 90.59 (RDL) vs 63.39 (raw-target LightGBM) on rel-stack user-engagement. It's not our result, and the task version may differ.

### Why the pipeline page is built this way
- **Plain HTML + CSS, one small script** (the expand/collapse buttons). No CDN or build step, so it opens offline and you can edit it by hand. Maintenance notes are in a comment at the top of the file.
- **Expandable `<details>` sections** make it dense without being noisy. Each step has the same blocks: why, reads/never reads, does, checks, outputs, if it fails, feeds. A reader sees the reasoning behind every step without scrolling through walls of text.
- **Phase 1 is detailed; layers 3–8 only carry their key logic.** Each layer gets written in full when it starts, so the page can't run ahead of the gates.
- **E-A appears greyed and dashed:** it is context we must respect, not work we do.
- **No numbers yet.** Every number on the page must come from a run under `runs/`.

---

## 2026-12-10 — First pass: reading, database identity, Step 1.1

### What I read
- `Docs/MAIN-DOCUMENTATIONS` (product brief, technical spec).
- `Docs/E-P` spec and the whole E-P kit: README, project tree, evidence register, HYPOTHESIS.MD, contract addendum, playbooks 00–08, the 4 diagrams, charter, sources, templates.
- `Docs/CONTRACT/CONTRACT.md` (the same file is copied twice inside the kit).
- I did not open `Docs/E-A` at this point (read later for context, see the entry above).

### What I concluded
1. **E-P's job** is a fair, strong conventional route: SQL features + Dummy → Logistic → tree → LightGBM (EP-RAW, EP-REF, EP-OWN), on the same data, task, splits and evaluator as E-A, with time, memory and effort measured. It gives E-A a baseline to beat, or shows that tabular is enough.
2. **The database** is RelBench v1 `rel-stack`, task `user-engagement`. Every doc agrees on this.
3. **The cloned repo already gives us the source lock.** The LFS pointers hold each file's real size and SHA-256, so I filled `configs/dataset.yaml` without downloading anything.
4. **Reality already contradicts two docs** (details in `database_understanding.md` §9):
   - The horizon is 91 days in the task manifest; our contract says 2 years.
   - `HYPOTHESIS.MD` has wrong rel-stack row counts and lists columns that don't exist in this snapshot.

### Why Step 1.1 looks the way it does
- **Footers only.** A parquet file's footer holds the schema, row count and per-column statistics. DuckDB fetches just that part over HTTP, so we get exact counts and types for a few MB of traffic. Downloading the data comes later, when we need values.
- **Hashes before facts.** If the bytes aren't the pinned ones, every number after is meaningless, so the hash checks run first and are HARD.
- **HARD vs CLAIM checks.** A manifest key missing from a parquet file breaks our contract: HARD, stop. A doc's row count being wrong is information: CLAIM, record and continue. Mixing the two would either stop us for nothing or hide real failures.
- **Write → audit → publish.** Outputs go to a temporary folder, the audit runs, and only a clean audit publishes `step_1_1/` with `_SUCCESS.json`. A failed run is named `__FAILED`, so it can't be mistaken for a good one.
- **No version pins yet.** I don't know which DuckDB version Colab ships today. Step 1.1 records it, and we pin what we observed (an ADR) instead of guessing.

### What I'm unsure about
- DuckDB documents `hf://…@branch/…`. A full commit SHA should work the same way, but I haven't seen it run. If cell 6 fails on the path, set `USE_HTTPS_RESOLVE = True` in the config cell and rerun.
- The site identity (Cross Validated) and the code meanings in `database_understanding.md` §7 are from memory until 1.1 and 1.3 confirm them.
- The `user-badge` manifest has the same mismatch (91 days vs "2 years" in its description). Not our task yet; noted for the second-task experiment.
- The laptop had 0.4 GB of free RAM when I checked. That is one more reason to keep all execution on Colab.

### Decisions proposed (outcomes in the entry above)
| ID | Question | Options | My lean and why |
|---|---|---|---|
| D1 | Pin commit `21d7284d` as the Phase 1 snapshot? | A) yes · B) pick another commit | **A.** It is the latest commit and the last rel-stack change (2026-10-05) is included. E-A must use the same one. |
| D2 | Horizon: 91 days (manifest) or 2 years (our contract)? | A) treat 91 days as the working assumption, prove it in 1.4, then ADR + tell E-A · B) raise it with E-A now, before any evidence | **A.** We can bring E-A evidence instead of an opinion. Steps 1.1–1.3 don't depend on the horizon. |
| D3 | Test-split rule: read only `OwnerUserId` + `timestamp`, never `contribution`? | A) yes · B) allow reading test labels for label-rate stats | **A.** "Zero peeking" is one of your five rules. The label rate on train and val is enough for planning. |
| D4 | How do we stage the database on Colab (needed by step 1.3)? | A) query Hugging Face remotely each time, reading only needed columns · B) download `rel-stack/db` (995 MB) to Colab once per session, or keep it in Google Drive, verify SHA-256, query locally | **B.** It matches "stage the snapshots with hashes": every byte gets hash-verified, and repeated scans are fast. A needs no Drive space but can't hash full files and re-streams on every scan. |
| D5 | Repo home and how outputs come back | A) `RDL/E-P-conventional-benchmark/`; you download each step's zip into `runs/<step>/` · B) a GitHub repo that Colab clones | **A for now.** It works today. B is better once we want Colab to read the SQL files and `configs/dataset.yaml` directly; that would be a later ADR. |
