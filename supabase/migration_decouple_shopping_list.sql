-- Migration: Decouple recipe measurements from shopping list checklist
-- Run this script once in the Supabase SQL Editor if your database already exists.

-- 1. Add free-text ingredients column on recipes
ALTER TABLE public.recipes
  ADD COLUMN IF NOT EXISTS ingredients_text text;

-- 2. Make recipe_ingredients.quantity optional/nullable
ALTER TABLE public.recipe_ingredients
  ALTER COLUMN quantity DROP NOT NULL;

DO $$
DECLARE
  v_constraint text;
BEGIN
  SELECT conname INTO v_constraint
  FROM pg_constraint
  WHERE conrelid = 'public.recipe_ingredients'::regclass
    AND contype = 'c'
    AND pg_get_constraintdef(oid) ILIKE '%quantity%';

  IF v_constraint IS NOT NULL THEN
    EXECUTE format(
      'ALTER TABLE public.recipe_ingredients DROP CONSTRAINT %I',
      v_constraint
    );
  END IF;
END;
$$;

-- 3. Recreate shopping_list_view (DROP first because column list changes)
DROP VIEW IF EXISTS public.shopping_list_view;

CREATE VIEW public.shopping_list_view
WITH (security_invoker = true) AS
SELECT DISTINCT
  i.id AS ingredient_id,
  i.name,
  i.category
FROM public.orders o
JOIN public.order_items oi ON oi.order_id = o.id
JOIN public.recipe_ingredients ri ON ri.recipe_id = oi.recipe_id
JOIN public.ingredients i ON i.id = ri.ingredient_id
WHERE o.status = 'pending'
ORDER BY i.category, i.name;

-- 4. Optional backfill for starter recipes if ingredients_text is empty
UPDATE public.recipes
SET ingredients_text = E'250g all-purpose flour\n80g cocoa powder\n300g white sugar\n2 large eggs\n200ml evaporated milk\n1x 8-inch cake box'
WHERE name = 'Choco Moist Cake' AND ingredients_text IS NULL;

UPDATE public.recipes
SET ingredients_text = E'250g all-purpose flour\n200g butter\n200g white sugar\n4 large eggs\n120ml fresh milk\n2 tsp baking powder'
WHERE name = 'Butter Cake' AND ingredients_text IS NULL;
