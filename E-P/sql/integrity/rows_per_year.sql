-- Rows per calendar year of one table in the landed source, and how many of them the staged snapshot keeps.
-- Params: table, rel, time_col, cutoff
-- columns:
--   table_name: source table
--   year: calendar year of the time column
--   rows: source rows dated in that year
--   staged_rows: source rows of that year dated up to the cutoff, i.e. the rows staging keeps
SELECT
    '{table}'                                                           AS table_name,
    year("{time_col}")                                                  AS year,
    count(*)                                                            AS rows,
    count(*) FILTER (WHERE "{time_col}" <= TIMESTAMP '{cutoff}')        AS staged_rows
FROM {rel}
GROUP BY 2
