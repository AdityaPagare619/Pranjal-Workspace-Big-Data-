# Layer 2 · Staging and first profile — the study behind it

**Status:** written 2026-12-11 while step 1.3 was being finished. Facts are marked: **[E-P]** our measured result · **[UP]** upstream code (read from `stanford-star/relbench` `main` on 2026-12-11; our pinned files may come from an older version) · **[HYP]** hypothesis the data may refute.

## 1. What this layer is for
Turn pinned bytes into a working set that is (a) provably the pinned data, (b) small and fast to read, (c) physically unable to contain information from after the test seed, and (d) described by facts that later layers re-assert. It also answers the questions every later join and feature depends on: what is a key, what does a NULL foreign key mean, how many rows does a join create, which clock do the times use, and do we understand the label exactly.

A layer is done when the staged snapshot is published and verified, every register row for keys, joins, time and labels is VERIFIED / FINDING / DEFERRED, and gate G0 passes.

## 2. The pipeline of this layer
```
HF @ pinned commit ──land + SHA-256──▶ raw (1.05 GB, per session, 21 s) ──project + cut at 2021-01-01──▶ staged v1 (34 MB)
                                                                              │ prove: count identity · types · row digest
                                                                              ▼
                      Drive: staging/v1/ + MANIFEST.json ──load (verify) each session──▶ views: users, posts, … · task_*
                                                                              │
                              integrity (keys · time · footers · FKs · fan-out · codes) ── labels (verbatim SQL · control)
```

## 3. Design decisions and what was rejected
| Decision | Why | Rejected, and why |
|---|---|---|
| Land the full raw files each session and hash them ourselves | Closes the provenance gap (the 995 MB of tables were trusted through Hugging Face's reported hash). Costs 21 s. | Persisting raw on Drive: no new trust, slow reads. Remote column reads: cannot hash what is read, re-streams on every query. |
| Physically cut rows after 2021-01-01 at staging **[UP]** RelBench's `get_db(upto_test_timestamp=True)` does the same | A test label cannot be computed from a file that does not hold its window, whoever writes the query. The 4,247,264 staged rows equal the row count the paper reports for rel-stack **[E-P]** | Keep everything and filter in every query: one forgotten `WHERE` leaks. |
| Types exactly as stored | Rule R9 (no type change in Phase 1). A plain digest comparison is then a valid proof. | Casting TIMESTAMP_NS to TIMESTAMP: needs its own losslessness proof and buys nothing. |
| Identity of a staged file = its content digest, not its bytes | The same rows can be encoded into different parquet bytes. SHA-256 answers "is the copy intact"; the digest answers "is this the same data". Both are checked. | SHA-256 alone as identity: a re-run could differ byte-wise and look like corruption, or hide a real change. |
| Versioned, immutable `staging/v1` on Drive | A result must trace to one snapshot. Changing the data means a new version, never an overwrite. | In-place updates. |
| Verbatim manifest SQL for the label check, plus a 730-day negative control | The contract text itself is the strongest evidence. A comparison that cannot tell 91 from 730 days proves nothing. | A re-implemented "equivalent" SQL: a second reading of the contract can share our misreading. |
| DuckDB + Parquet, no Postgres or Spark | 34 MB staged; everything fits in RAM; the cost is in correctness, not scale. | Spark / Postgres: operational weight with nothing to gain at this size. |

## 4. Concepts, with the failure each one prevents
- **Grain.** One task row is `(OwnerUserId, timestamp)`. A feature table at any other grain silently multiplies or drops rows.
- **Conservation checks.** For any filter, `kept + removed + unclassifiable = input`. Here `NULL` time compares false to both `<=` and `>`, so a row with no time would vanish from both sides and every count would still "look right". STG-02 includes the third term.
- **Content digest.** `md5(string_agg(row, ... ORDER BY key))`, NULL written as a marker, control characters as separators. It detects a changed value, a missing row, and (1, NULL) turning into (NULL, 1). The planted-defect tests prove it can fail.
- **Calibrated instruments.** Each SQL check first runs on a tiny table with hand-planted defects and must find exactly those. This is mutation testing in miniature, and it is why a green run can be believed.
- **Orphan vs NULL foreign key.** A NULL FK is "no parent"; an orphan is a non-NULL value with no matching parent. They are different facts. Use `NOT EXISTS` or an anti-join, never `NOT IN` (one NULL makes `NOT IN` return nothing). RelBench nulls dangling references **[UP]**, so we expect zero orphans in the source (FK-01).
- **Join cardinality.** A LEFT JOIN on a unique parent key never multiplies child rows. FK-02 proves it by comparing the joined row count with the table's own count, so a non-unique key cannot hide.
- **Fan-out.** Children per parent decide how many rows a join creates and how far neighbour sampling can reach. Features aggregate each child table separately before joining to the task grain; the fan-out table says why and where it matters.
- **Surrogate keys re-indexed in time order [UP].** RelBench sorts every table by its time column and numbers the primary key 0..n-1. So `Id` is a creation rank: a legitimate tenure signal for a user who exists at time t, and meaningless or leaky for one who does not (the #402 rows). It also means that cutting at the cutoff removes a suffix of ids, never a middle (KEY-04).
- **Id collisions across tables.** Every table's ids start at 0, so a post id and a comment id can be equal. The manifest SQL counts `count(distinct a.id)` over the union of posts, votes and comments, which undercounts. Its label only needs `>= 1`, so the label is unaffected, but that column is not an engagement count and must never become a feature. Our counts are per source table.
- **Time semantics.** Times are naive TIMESTAMP_NS (no zone). The population uses `<=` the seed, features use strictly `<` the seed, the label window is `(t, t+91d]`. Vote times look date-only (midnight), so votes on the seed day are in the population but not in features. The cutoff `<=` keeps 364 votes dated 2021-01-01 00:00:00 **[E-P]**.
- **Point-in-time correctness.** A value used at t was known before t. Staging enforces the cutoff once, for everything.
- **Write → audit → publish; evidence immutability.** A run publishes only if every HARD check passes. Executed notebooks and run folders are never edited.
- **Expectations as regression tests.** `configs/expectations.yaml` holds facts from earlier runs; every run re-asserts them. That is the monitoring of the data layer.

## 5. What we have found so far
| ID | Finding | Evidence |
|---|---|---|
| F24 | The source holds data far past the test cutoff, into 2023: 19.7–25.6% of every table is dated after 2021-01-01. My prediction (2–4%) assumed the data ended near April 2021 and was wrong. | piece 2: dropped rows per table; the per-year counts reconcile to them exactly (votes differ by the 364 rows at midnight on 2021-01-01) |
| F25 | Accounts start on 2010-07-19, but posts, comments and votes start on 2009-02-02: about 17 months of content predates the first account. This is the mechanism behind the early seeds' 6–10 users and relbench#402. **[HYP]** until the FK check measures it. | piece 2: first_time per table |
| F26 | Votes are stamped at midnight (first and last vote both 00:00:00.000). **[HYP]** until VOT-02. | piece 2 |
| F27 | The structural snapshot is 34.3 MB for 7 tables (33 columns) plus 1.5 MB of task files; landing the raw files takes 21 s. Compute is not the constraint on this dataset. | piece 1–2 |
| F28 | Staging equals RelBench's own cutoff-applied database: 4,247,264 rows, the paper's count. | piece 2 |

**Consequence for E-A (shared fact, not an artefact):** a loader that reads the Hugging Face files without applying the test cutoff sees about 21% more rows, two to three years of "future". The RelBench loader applies the cutoff by default; any direct Parquet read must apply it too.

## 6. Pitfalls this layer has already cost us, and the rule each one left
| Pitfall | Where | Rule |
|---|---|---|
| Hashing a Windows CRLF checkout instead of committed bytes | 1.1a | hash committed LF bytes |
| A relabelled check let a run publish | 1.1a | never relabel a check; fix the cause and re-run |
| Counts written as `68020.0` (DuckDB integer SUM is HUGEINT, pandas turns it into float) | 1.2a | cast counts in SQL, write CSVs from DuckDB |
| A CLAIM that used my definition instead of the source's | 1.2a CLM-17 | read the claim's own definition before writing the check |
| A check that could hardly fail (rows exactly at midnight) | 1.2a OD-4 | planted-defect tests |
| A prediction made from an assumption (data ends ~April 2021) | piece 2 | write predictions down, and treat a violated one as a finding |

## 7. What this layer still owes
Run 1.3a, its review and PR-003; the verification register rows V10–V18, V25, V27, V28; the G0 gate pack with the facts for E-A; ADR-0001 settled with the 730-day control; ADR-0002 (version pins).

## 8. Sources
`relbench/base/{task_base,task_entity,dataset,table,database}.py`, `byod/reindex_dataset.py`, `provenance/stack.py` and `check_provenance.py` (github.com/stanford-star/relbench); `rel-stack/tasks/user-engagement/manifest.yaml` at the pinned commit; DuckDB documentation for `read_parquet` (`file_row_number`), `COPY`, aggregate `ORDER BY`, `DESCRIBE`; RelBench paper (NeurIPS 2024) for the 4,247,264-row figure.
