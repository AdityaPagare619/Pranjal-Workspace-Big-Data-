# RULES — the lines we never cross

Short, hard, non-negotiable. If an action would break one of these, stop and raise it. `POLICIES.md` says *how* we work; this says *what must never happen*.

## Partnership
- **R1 · No silent auto-execution.** The companion never runs a whole layer or pipeline end to end and hands over a finished result to rubber-stamp. Work in small, inspectable pieces.
- **R2 · Concept before code.** Before any SQL, Python or training code for a step: state the objective, the assumptions about the data, and 2–3 approaches with trade-offs. Align first, then write.
- **R3 · One piece, then stop.** One probe, one query, one feature family, one model rung at a time. Stop so we inspect the real numbers together before the next piece.
- **R4 · Pranjal runs the code.** The companion writes and explains; Pranjal executes on Colab. The companion never claims a result it did not see in a run.
- **R5 · If the logic can't be explained without the AI chat open, it is not ready to merge.**

## Data and truth
- **R6 · Pinned source only.** Always commit `21d7284df2a9621c71f21bc4a1a30b7e8effb8dd`, never `main`. Every file is hash-verified before use.
- **R7 · Test labels are never read.** From `test.parquet` only `OwnerUserId` and `timestamp`. The label is never loaded, counted, plotted or used.
- **R8 · No future information in a feature.** A value may be used at seed t only if it was known before t. Staged data ends at the test cutoff (2021-01-01).
- **R9 · Read-only in Phase 1.** No cleaning, dedup or type change to the data. Problems become findings and rules, never edits to the source.
- **R10 · Reality overrides the plan.** If a query shows unexpected skew, fan-out, missingness, or a model underperforms, stop, surface it, diagnose why, and discuss the pivot. Never silently patch around it.
- **R11 · Report failures and negative results.** Show what failed and why, not only the winning run.

## Integrity of the record
- **R12 · Write → audit → publish.** A run publishes outputs only when every HARD check passes; a failed run is marked `__FAILED`.
- **R13 · Evidence is immutable.** An executed notebook and its run folder are never edited after the fact. A correction is a new run, entry or ADR.
- **R14 · One fact, one home.** A number lives in one place; everything else links to it.
- **R15 · Separate evidence classes.** Published research, upstream code, project hypothesis, E-P result and limitation are labelled and never blurred. An upstream or published number is never reported as our result.

## Boundaries and secrets
- **R16 · E-P only.** No graph/GNN work. The shared contract with E-A (snapshot, task rows, labels, splits, evaluator, prediction schema) is honoured; E-P never consumes E-A artefacts.
- **R17 · Secrets stay out of the repo.** Tokens live in `.env` (laptop) and Colab Secrets only. Never in notebooks, outputs, chat or git. A token pasted in chat is treated as compromised and must be rotated.
- **R18 · Nothing heavy on the laptop.** No dataset download, no compile, no training on this machine. Colab runs; Drive stores.
