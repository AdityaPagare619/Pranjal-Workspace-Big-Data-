-- Referential and temporal integrity of one foreign key. The same query runs on the raw and the
-- staged layer: raw shows the source as delivered; staged adds references to parents dated after
-- the cutoff, which staging leaves out. A LEFT JOIN on a unique parent key never multiplies rows.
-- Params: layer, child, fk, parent, child_rel, parent_rel, parent_pkey, child_time, parent_time
-- columns:
--   layer: raw = landed source file · staged = rows up to the cutoff
--   fk: child table and foreign-key column
--   parent: table the key points to
--   child_rows: rows in the child table
--   null_fk: child rows whose foreign key is NULL
--   orphans: child rows with a non-NULL foreign key that matches no parent row
--   matched: child rows whose foreign key matches a parent row
--   child_before_parent: matched child rows dated before their parent row
--   parents_with_earlier_children: distinct parents that have at least one child dated before them
--   max_days_child_before_parent: largest gap in calendar days between a child and its later parent; empty when child_before_parent is 0
SELECT
    '{layer}'                                                                   AS layer,
    '{child}.{fk}'                                                              AS fk,
    '{parent}'                                                                  AS parent,
    count(*)                                                                    AS child_rows,
    count(*) FILTER (WHERE c."{fk}" IS NULL)                                    AS null_fk,
    count(*) FILTER (WHERE c."{fk}" IS NOT NULL AND p."{parent_pkey}" IS NULL)  AS orphans,
    count(*) FILTER (WHERE p."{parent_pkey}" IS NOT NULL)                       AS matched,
    count(*) FILTER (WHERE c."{child_time}" < p."{parent_time}")                AS child_before_parent,
    count(DISTINCT p."{parent_pkey}") FILTER (WHERE c."{child_time}" < p."{parent_time}") AS parents_with_earlier_children,
    max(date_diff('day', CAST(c."{child_time}" AS TIMESTAMP), CAST(p."{parent_time}" AS TIMESTAMP)))
        FILTER (WHERE c."{child_time}" < p."{parent_time}")                     AS max_days_child_before_parent
FROM {child_rel} c
LEFT JOIN {parent_rel} p ON p."{parent_pkey}" = c."{fk}"
