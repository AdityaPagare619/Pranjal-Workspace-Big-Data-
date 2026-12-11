-- Observed values of one coded column in the landed source, with row counts (V15).
-- Params: table, column, rel
-- columns:
--   table_name: source table
--   column_name: coded column
--   value: observed value, as text
--   rows: rows with this value
SELECT
    '{table}'                       AS table_name,
    '{column}'                      AS column_name,
    CAST("{column}" AS VARCHAR)     AS value,
    count(*)                        AS rows
FROM {rel}
GROUP BY "{column}"
