# Layer 3 · Schema and quality — the study behind it

**Status:** design, written 2026-12-11 after run 1.3a. Evidence classes: **[E-P]** our result · **[UP]** upstream · **[DOC]** a document · **[HYP]** hypothesis. The notebook for step 2.1 is written after PR-002 and PR-003 are approved (WORKFLOW §3), from this design.

## 1. What this layer is for
Layer 2 told us what is true. Layer 3 decides what to do about each awkward thing, without ever editing the data, and measures what layer 2 could not reach. Its output is a rulebook that layer 5 (features) and layer 6 (evaluation) read, plus a column profile. In database terms: layer 2 was constraint discovery and referential integrity; layer 3 is the data-quality rule catalogue (profiling, classification, treatment, test), the part of a data warehouse team's work that turns findings into enforceable policy.

## 2. Concepts
- **Data quality dimensions** (the standard list) and where each one lives in this project:
  completeness (NULLs: K4, null scan) · uniqueness (keys: K1; natural duplicates are still unmeasured) · validity (code values: K9) · consistency across tables (foreign keys: K4, K5; time order between parent and child: T5) · timeliness (the cutoff: S2) · accuracy (not checkable here: there is no ground truth beyond the source).
- **Class before treatment.** The same symptom needs different handling by origin: a *source artefact* (the dump hides voters), a *benchmark artefact* (RelBench renumbered ids, nulled references), *real behaviour* (power users, dormancy) or a *defect* (an actual error). Treating behaviour as a defect deletes signal; treating a defect as behaviour feeds noise to the model.
- **Rule, not repair.** A treatment is a statement applied where the data is used (feature SQL, evaluation slice, E-A contract). Cleaning inside the data would break the identity of the snapshot (ADR-0004) and the comparability with E-A.
- **NULL semantics.** A NULL foreign key here means "parent absent" (K4), not "unknown" and not zero. The right feature for a missing parent is an indicator plus a NULL, never an imputed 0. Aggregates over zero children give 0 (none in the window); a user who never acted has NULL recency (never). These two zeros and NULLs must stay different.
- **Heavy tails.** With one user at 6.7% of all comments (K7), means and sums are driven by a few entities. The treatment is a monotone transform (log, rank) inside model preparation, with the raw count kept for tree models, which are scale-free.
- **Natural duplicates.** Rows that repeat everything except the surrogate key (same user, post and time) inflate event counts. Layer 3 measures them and sets a counting rule (rows vs distinct timestamps), because a feature that counts rows and a label that tests `>= 1` can disagree.
- **Tenure proxies.** `Id` is a creation rank (K1). It is a legitimate tenure signal for an entity that exists at the seed and a leak for one that does not (T5). The rule is about *existence at t*, not about whether the column is "allowed".

## 3. What is still unmeasured (step 2.1 will measure it)
| ID | Question | How (staged unless noted) | Output |
|---|---|---|---|
| M1 | Who are the pre-account authors (F34)? Gap in days between a post and its author's account, bucketed; share of events dated before the first account (2010-07-19); 306 train users against the 2,135 staged users with a pre-account post. | posts, comments, postHistory against users; task rows | `pre_account_authors.csv` |
| M2 | What are the Community account's 396 posts (type, year)? Why are 39 of its 40 train rows positive? | posts of user 0, per seed | `community_account.csv` |
| M3 | Who are the heavy users? Top 20 by comments and by postHistory: share of the table, active span, events per active day, maximum events in one day, display name (raw). | comments, postHistory; raw users for the name | `heavy_users.csv` |
| M4 | Natural duplicates: rows that share every column but the key, per table; badge batches (same user and time); postHistory rows per edit (same post, user and time). | all 7 tables | `natural_duplicates.csv` |
| M5 | NULL owners over time: share of posts and comments with a NULL user by year (deleted accounts accumulate). | posts, comments | `null_owner_by_year.csv` |
| M6 | The 16 NULL `AccountId` values and the DOUBLE type: which users, are they special accounts. | users (raw for `AccountId` text range) | `account_id_nulls.csv` |
| M7 | Display-name fallbacks (A9, A10): rows with a name and a NULL user, and the reverse, in comments, posts, postHistory. | raw text columns, source-level | `display_name_fallbacks.csv` |
| M8 | `Title` and `Tags` NULLs by PostTypeId (A6). | raw posts | `title_tags_by_type.csv` |
| M9 | Column profile of the 33 staged columns: distinct, minimum, maximum, NULLs. Finishes the data dictionary. | staged | `column_profile.csv` |

## 4. Predictions written before the run
| ID | Prediction | If wrong, it means |
|---|---|---|
| H-M1 | Pre-launch content (dated before 2010-07-19) explains the early seeds but fewer than half of the pre-account posts; the long gaps (years) come from accounts created long after their posts (merged or re-created accounts). | the whole effect is migration, and one cutoff date describes it |
| H-M2 | Community's posts are tag wikis and excerpts (post types 4 and 5), created in bursts. | it owns normal posts, and the population rule is more subtle |
| H-M3 | The top commenter and the top editor are human power users (median events per active day below 50), not bots. | there is automated activity to treat as a class |
| H-M4 | At least 10% of badge rows share a (user, time) with another badge (batch awards); most postHistory edits write several rows at one timestamp. | event counts must be per distinct timestamp, not per row |
| H-M5 | The share of NULL owners rises with the year of the post (accounts deleted later). | NULL owners are structural, not accumulating |
| H-M6 | The NULL `AccountId` rows are system or early accounts, including Community. | they are ordinary accounts and the NULL has another cause |

## 5. The rule catalogue (draft in `configs/quality_rules.yaml`)
15 rules, each tied to a constraint, with its class, treatment, where it is applied, its test and who decides. Six wait for a measurement (M1–M9) before they are final: Q-03 (attribute existence), Q-05 (postHistory counting), Q-08 (heavy-tail policy), Q-12 (NULL features), Q-13 (`AccountId`), Q-15 (duplicate counting).

## 6. Method and what was rejected
| Choice | Why | Rejected |
|---|---|---|
| One run that measures M1–M9 and calibrates its own tests | The measurements share the staged snapshot and take seconds each (layer 2 ran in under 3 minutes). | Nine small runs: no gain at this size, more paperwork. |
| Rules as data (`quality_rules.yaml`) with a SQL test per rule | The feature SQL and the evaluation code read the same rule, so a rule cannot be applied in one place and forgotten in another. | Rules only in prose: they drift from the code. |
| Raw text columns read only for source-level audits (M6–M8), once, and not staged | Text is 92% of the bytes and ties to no feature yet (G5). | Staging text now: speculative. |
| Treat JOINT rules as proposals with a stated default | Work continues; E-A's answer replaces the default. | Waiting for E-A before any rule runs. |

## 7. Pitfalls this layer must not repeat
Writing a CLAIM from memory (VOT-01); treating a midnight artefact as a defect (OD-7); a prediction made from an assumption (S2); a check that cannot fail. Each measurement gets a planted-defect test first.

## 8. What the layer owes the next one
The rulebook, the column profile, the completed data dictionary, a feature-eligibility column, and the JOINT answers or their defaults. Layer 4 designs its EDA around the same rows: M3 and M4 already define how events are counted.

## 9. Sources
Run 1.3a (`step_1_3_stage_and_integrity/runs/run_1_3a/`), `docs/constraints.md`, RelBench `provenance/stack.py` and `base/dataset.py` [UP], the Stack Exchange data-dump documentation [DOC], the six standard data-quality dimensions.
