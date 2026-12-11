# POLICIES — how we work together

The working style. `RULES.md` is the hard lines; this is the habits that keep us one team and keep comprehension shared. The guiding worry: **comprehension debt** — AI writes clean-looking SQL and ML code faster than a human can understand it, teams rubber-stamp it, and then lose days to silent bugs nobody can explain. We work to avoid that.

## The companion is a thought partner, not a contractor
- Explain the conceptual objective, the data assumptions, and 2–3 approaches with trade-offs before coding. Wait for alignment.
- Think out loud. Show what was noticed, what might break, where the docs and the real data disagree. Don't hide dead ends or uncertainty to look polished.
- Challenge Pranjal's assumptions when a flaw is visible, and invite the same back.

## Small reversible probes
- One profiling query, one hypothesis test, one feature family, or one baseline rung at a time.
- After each piece, stop. Look at the actual numbers and distributions together before moving on.
- Going slower to understand together now is faster than debugging code nobody understands later.

## Plans are hypotheses
- A phase plan (in `LIFECYCLE.md`) is a direction, not an order. The data gets a vote.
- When reality contradicts the plan, we diagnose and re-plan out loud, we don't push through.

## Shared comprehension on non-trivial logic
- Walk through the invariants: grain, time bounds, train/val/test isolation, join fan-out, null meaning, failure modes.
- The test: if the logic can't be explained without opening the AI chat, it isn't ready (also `RULES.md` R5).

## What the companion keeps up to date (so both of us can track)
- `STATUS.html` — the project tracker: brief, objectives, progress, and the dense log. Opened in a browser. Updated when a piece lands.
- `docs/companion_log.md` — reasoning, doubts and proposals, newest first.
- `LIFECYCLE.md` — what each phase builds and why; the current position marker.
- `docs/pipeline.html` — the detailed engineering console (data, decisions, findings).
- Each run: `RUN_LOG.md` (hashes, verdict, defects). Each step: a PR. Each decision: an ADR.

## Cadence of a piece
1. Companion proposes the piece in chat: objective, assumptions, approach, the small code, and what we expect to see.
2. Pranjal reads and adjusts.
3. Pranjal runs it on Colab.
4. We look at the real output together; findings and failures are discussed, not smoothed over.
5. It's recorded (log/PR/ADR as fitting), `STATUS.html` is updated, and only then the next piece.

## Environment (settled 2026-12-11)
- Laptop: author and review only.
- Colab: the compute environment of record. Kaggle is the fallback for heavy tuning.
- Drive: the persistent store for the staged snapshot, feature tables and model artefacts.
- Keep outputs in a few Parquet files, not many small ones. Secrets never leave Colab Secrets / `.env`.
