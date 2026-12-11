-- Entity integrity, key order and clock precision of one table, read from the landed source file.
-- RelBench sorts every table by its time column and then renumbers the primary key 0..n-1 in row
-- order (byod/reindex_dataset.py). If that holds, ids_off_row_position and time_inversions are 0.
-- Params: table, path (raw parquet), pkey, time_col, cutoff
-- columns:
--   table_name: source table
--   rows: rows in the source file (full scan)
--   null_ids: rows whose primary key is NULL
--   distinct_ids: distinct primary-key values
--   min_id: smallest primary key
--   max_id: largest primary key
--   ids_off_row_position: rows whose primary key differs from their 0-based row position in the file
--   time_inversions_in_id_order: rows dated earlier than the previous row when rows are ordered by primary key
--   null_times: rows with a NULL time column
--   first_time: earliest value of the time column
--   last_time: latest value of the time column
--   sub_microsecond_times: times that change when cast from TIMESTAMP_NS to TIMESTAMP (0 = the cast is lossless)
--   midnight_times: times exactly at 00:00:00
--   rows_after_cutoff: rows dated after the test cutoff; staging leaves these out
WITH t AS (
    SELECT "{pkey}" AS id, "{time_col}" AS ts, file_row_number AS pos
    FROM read_parquet('{path}', file_row_number = true)
),
ordered AS (
    SELECT ts, lag(ts) OVER (ORDER BY id) AS previous_ts FROM t
)
SELECT
    '{table}'                                                                   AS table_name,
    count(*)                                                                    AS rows,
    count(*) FILTER (WHERE id IS NULL)                                          AS null_ids,
    count(DISTINCT id)                                                          AS distinct_ids,
    min(id)                                                                     AS min_id,
    max(id)                                                                     AS max_id,
    count(*) FILTER (WHERE id IS DISTINCT FROM pos)                             AS ids_off_row_position,
    (SELECT count(*) FROM ordered WHERE ts < previous_ts)                       AS time_inversions_in_id_order,
    count(*) FILTER (WHERE ts IS NULL)                                          AS null_times,
    CAST(min(ts) AS TIMESTAMP)                                                  AS first_time,
    CAST(max(ts) AS TIMESTAMP)                                                  AS last_time,
    count(*) FILTER (WHERE CAST(CAST(ts AS TIMESTAMP) AS TIMESTAMP_NS) <> ts)   AS sub_microsecond_times,
    count(*) FILTER (WHERE CAST(ts AS TIMESTAMP) = date_trunc('day', CAST(ts AS TIMESTAMP))) AS midnight_times,
    count(*) FILTER (WHERE ts > TIMESTAMP '{cutoff}')                           AS rows_after_cutoff
FROM t
