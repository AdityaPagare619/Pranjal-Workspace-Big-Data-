# Phase 2 mini contract — quality rules for rel-stack

**Status:** PROPOSED 2026-12-11, becomes active when Pranjal signs and gate G0 is closed · **Parties:** Pranjal (E-P owner), the E-P companion, the data (staged snapshot `v1`)
**Covers:** layer 3 (schema and quality). Layer 4 does not start until gate G1 passes.

## 1. Why this phase exists
Phase 1 established what is true about the data (`docs/constraints.md`). Phase 2 decides what we do about each thing that is awkward: every anomaly gets a class, a treatment and a test, and the few things still unmeasured get measured. The data is never edited (rule R9). Treatments are applied inside feature SQL, evaluation and the contract with E-A, so the staged snapshot stays a faithful, versioned copy of the source.

## 2. Inputs
| Item | Value |
|---|---|
| Snapshot | `zfrdl-ep/staging/v1/` on Drive, md5-anchored in `configs/expectations.yaml` (ADR-0004) |
| Source-level audits | the landed raw files, only for what staging does not hold (text columns) |
| Knowledge | `docs/constraints.md`, `docs/verification_register.md`, the open anomalies in the console |
| Draft rules | `configs/quality_rules.yaml` (15 rules, 6 still waiting for a measurement) |

## 3. Goals
| ID | Goal | Step |
|---|---|---|
| P2-G1 | Measure what is still unmeasured: who the pre-account authors are, the Community account's content, the heavy users, repeated timestamps, NULL owners over time, display-name fallbacks, `AccountId`. | 2.1 |
| P2-G2 | Profile every staged column (distinct count, minimum, maximum, NULLs) and finish the data dictionary. | 2.1 |
| P2-G3 | Turn each constraint into a rule row (class, treatment, where applied, SQL test, who decides) with its before/after counts. | 2.1 |
| P2-G4 | Agree the JOINT rules with E-A: Community account, attribute-existence, `Id` as a feature, cutoff, time convention. | gate |
| P2-G5 | Write the quality report from the run, so layer 5 can read the rules instead of re-deriving them. | 2.1 |

## 4. Rules for this phase
1. **Read-only.** A rule changes how features and metrics are computed, never the staged data.
2. **Every rule has a test** that fails when the rule is not applied (calibrated on a planted defect, as in layer 2).
3. **Classes:** source artefact · benchmark artefact · real behaviour · defect. **Treatments:** keep · flag · exclude inside features · escalate to E-A.
4. **Population, label and time rules are JOINT.** Representation rules stay route-local.
5. **Predictions are written before the run** (`LAYER_STUDY.md` §4); a refuted one is a finding.

## 5. Deliverables
Quality report (`docs/quality_report.md` generated from the run), `configs/quality_rules.yaml` v1, the column profile and the completed data dictionary, one run (2.1) with manifest and hashes, one PR, a JOINT note for Aditya.

## 6. Exit gate G1
- [ ] Every constraint marked **rule** in `docs/constraints.md` has a rule row with a class, treatment and test.
- [ ] Every open anomaly (A1, A6, A9, A10, A13, A20–A22) is resolved or deferred with a reason.
- [ ] The data dictionary has no "not measured" cell for a staged column.
- [ ] JOINT rules are sent to E-A; their answers are recorded or marked pending with a default.
- [ ] The quality report is shared with E-A.

## 7. Sign-off
Sign-off: ____________________ (P) · Date: __________
