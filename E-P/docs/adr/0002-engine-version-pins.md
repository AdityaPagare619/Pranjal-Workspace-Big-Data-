# ADR-0002: Pin DuckDB 1.3.2 and huggingface_hub 1.33.0
Status: proposed · Date: 2026-12-11 · Owner: Pranjal (E-P) · E-A review needed: no (route-local)
Context: Colab's image changes without notice. Query plans, Parquet reading and the integer `SUM` type (HUGEINT) depend on the engine version (finding OD-1, run 1.2a).
Options tested: A) Colab defaults. B) pin both packages and check them at the start of every run.
Evidence: runs 1.1b, 1.2a and 1.3a all ran on DuckDB 1.3.2 and huggingface_hub 1.33.0; run 1.3a asserts both (ENV-01, ENV-02) and the HUGEINT behaviour (ENV-04).
Decision: pin `duckdb==1.3.2` and `huggingface_hub==1.33.0` in every notebook; Python and pandas are recorded, not pinned.
Why: the same engine version gives the same plans and types, so a result can be reproduced; pinning Python or pandas can break Colab's image for no gain.
Consequences: a notebook fails at ENV-01/02 if the pin drifts. Upgrading is a new ADR, followed by a re-run of the regression checks.
Rejected: Colab defaults, because a silent engine change would look like a data change.
Revisit when: DuckDB or the Colab image forces an upgrade, or layer 6 needs a library that conflicts.
