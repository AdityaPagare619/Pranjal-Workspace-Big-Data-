-- Children per parent along one foreign key, staged layer: how many rows a join along it can create.
-- Quantiles are over parents with at least one child; parents_with_children says how many those are.
-- Feature SQL aggregates children before joining them to the task grain; these numbers say why.
-- Params: child, fk, parent, child_rel, parent_rel, parent_pkey
-- columns:
--   fk: child table and foreign-key column
--   parents: rows in the parent table
--   parents_with_children: parents with at least one child row
--   children: child rows that match a parent
--   p50: median children per parent, among parents with children
--   p95: 95th percentile of children per parent, among parents with children
--   p99: 99th percentile of children per parent, among parents with children
--   max_children: most children of any single parent
WITH per_parent AS (
    SELECT p."{parent_pkey}" AS id, count(c."{fk}") AS n
    FROM {parent_rel} p
    LEFT JOIN {child_rel} c ON c."{fk}" = p."{parent_pkey}"
    GROUP BY p."{parent_pkey}"
)
SELECT
    '{child}.{fk}'                                   AS fk,
    count(*)                                         AS parents,
    count(*) FILTER (WHERE n > 0)                    AS parents_with_children,
    CAST(sum(n) AS BIGINT)                           AS children,
    quantile_disc(n, 0.5)  FILTER (WHERE n > 0)      AS p50,
    quantile_disc(n, 0.95) FILTER (WHERE n > 0)      AS p95,
    quantile_disc(n, 0.99) FILTER (WHERE n > 0)      AS p99,
    max(n)                                           AS max_children
FROM per_parent
