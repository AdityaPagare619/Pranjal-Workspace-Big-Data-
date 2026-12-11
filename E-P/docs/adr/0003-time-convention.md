# ADR-0003: Times are naive, read as UTC, never converted
Status: proposed · JOINT · Date: 2026-12-11 · Owner: Pranjal (E-P) · E-A review needed: yes (Aditya)
Context: every time column is TIMESTAMP_NS without a time zone (F7). The seeds, the label window and the cutoff are all compared against them. Vote times are dates only (midnight).
Options tested: A) keep times as stored and read them as UTC. B) cast to TIMESTAMPTZ. C) convert to a local zone.
Evidence: run 1.3a: no sub-microsecond part in any of the 7 time columns; DuckDB session time zone UTC (ENV-03); the shipped labels are reproduced exactly with naive comparisons (LBL-02); Stack Exchange dumps are UTC [DOC, from memory].
Decision: times stay naive as stored and are read as UTC. No cast to a zone anywhere. Comparisons use `<=` for the population, strict `<` for features, `(t, t + 91 days]` for the label. Votes are day-resolution events.
Why: the contract (manifest SQL) compares naive times, and the labels reproduce exactly that way. Any zone conversion could move an event across a seed boundary.
Consequences: calendar features (hour, weekday) are in UTC; the laptop's +05:30 never enters a result. Votes on the seed day count for the population but never for features.
Rejected: TIMESTAMPTZ and local zones, because they change boundaries without changing the contract.
Revisit when: a source with real zones is added, or the dump's UTC claim is contradicted by the data.
