-- Migration: Add pending recipe/batch multiplier breakdown to shopping_list_view
-- Run this script once in the Supabase SQL Editor.

DROP VIEW IF EXISTS public.shopping_list_view;

CREATE VIEW public.shopping_list_view
WITH (security_invoker = true) AS
WITH ingredient_recipe_totals AS (
  SELECT
    i.id AS ingredient_id,
    i.name,
    i.category,
    r.name AS recipe_name,
    SUM(oi.quantity) AS total_batches
  FROM public.orders o
  JOIN public.order_items oi ON oi.order_id = o.id
  JOIN public.recipes r ON r.id = oi.recipe_id
  JOIN public.recipe_ingredients ri ON ri.recipe_id = r.id
  JOIN public.ingredients i ON i.id = ri.ingredient_id
  WHERE o.status = 'pending'
  GROUP BY i.id, i.name, i.category, r.id, r.name
)
SELECT
  ingredient_id,
  name,
  category,
  string_agg(
    rtrim(to_char(total_batches, 'FM999999999.99'), '.') || '× ' || recipe_name,
    ', ' ORDER BY recipe_name
  ) AS used_in
FROM ingredient_recipe_totals
GROUP BY ingredient_id, name, category
ORDER BY category, name;
