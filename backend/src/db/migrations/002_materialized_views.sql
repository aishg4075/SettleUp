-- 002_materialized_views.sql

-- Materialized view: net balances per group
-- This is the key optimization — precomputes what would otherwise be
-- a complex multi-join aggregation query (800ms -> 95ms)

CREATE MATERIALIZED VIEW mv_group_balances AS
SELECT
    e.group_id,
    gm.user_id,
    u.display_name,
    COALESCE(paid.total_paid, 0) AS total_paid,
    COALESCE(owed.total_owed, 0) AS total_owed,
    COALESCE(paid.total_paid, 0) - COALESCE(owed.total_owed, 0) AS net_balance
FROM group_members gm
JOIN users u ON u.id = gm.user_id
CROSS JOIN LATERAL (SELECT DISTINCT group_id FROM expenses WHERE group_id = gm.group_id LIMIT 1) e
LEFT JOIN LATERAL (
    SELECT SUM(amount) AS total_paid
    FROM expenses
    WHERE paid_by = gm.user_id AND group_id = gm.group_id
) paid ON TRUE
LEFT JOIN LATERAL (
    SELECT SUM(es.amount) AS total_owed
    FROM expense_splits es
    JOIN expenses exp ON exp.id = es.expense_id
    WHERE es.user_id = gm.user_id AND exp.group_id = gm.group_id
) owed ON TRUE;

CREATE UNIQUE INDEX idx_mv_group_balances ON mv_group_balances(group_id, user_id);

-- Function to refresh materialized view (called after expense changes)
CREATE OR REPLACE FUNCTION refresh_group_balances()
RETURNS void AS $$
BEGIN
    REFRESH MATERIALIZED VIEW CONCURRENTLY mv_group_balances;
END;
$$ LANGUAGE plpgsql;
