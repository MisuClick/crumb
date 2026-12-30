-- Homebaker Order & Ingredient Aggregator Seed Data
-- Run after supabase/schema.sql. Safe to run multiple times.

-- 1. Seed Ingredients
INSERT INTO public.ingredients (name, unit, category, stock_on_hand)
VALUES
  ('All-Purpose Flour', 'g', 'Dry Goods', 0),
  ('Cocoa Powder', 'g', 'Dry Goods', 0),
  ('White Sugar', 'g', 'Dry Goods', 0),
  ('Baking Powder', 'tsp', 'Dry Goods', 0),
  ('Eggs', 'pcs', 'Dairy & Eggs', 0),
  ('Evaporated Milk', 'ml', 'Dairy & Eggs', 0),
  ('Butter', 'g', 'Dairy & Eggs', 0),
  ('Fresh Milk', 'ml', 'Dairy & Eggs', 0),
  ('8-inch Cake Box', 'pc', 'Packaging', 0)
ON CONFLICT (name) DO NOTHING;

-- 2. Seed Recipes
INSERT INTO public.recipes (name, base_yield, cook_time, heat_setting, instructions)
VALUES
  (
    'Choco Moist Cake',
    1,
    '35-40 mins',
    '180°C (350°F)',
    E'1. Preheat oven to 180°C (350°F) and line an 8-inch round pan.\n2. Whisk together all-purpose flour, cocoa powder, and white sugar in a large bowl.\n3. Add eggs and evaporated milk; whisk until smooth and glossy.\n4. Pour batter into the lined pan and bake for 35-40 mins until a toothpick comes out with a few moist crumbs.\n5. Cool completely before transferring into an 8-inch cake box.'
  ),
  (
    'Butter Cake',
    1,
    '45 mins',
    '175°C / Medium fire',
    E'1. Preheat oven to 175°C (medium fire) and grease an 8-inch cake tin.\n2. Cream softened butter and white sugar until pale and fluffy.\n3. Beat in eggs one at a time, scraping down the bowl between additions.\n4. Sift together all-purpose flour and baking powder.\n5. Alternate folding dry ingredients and fresh milk into the batter until just combined.\n6. Bake for 45 mins until golden brown and springy to the touch.'
  )
ON CONFLICT (name) DO NOTHING;

-- 3. Seed Recipe Ingredients: Choco Moist Cake
INSERT INTO public.recipe_ingredients (recipe_id, ingredient_id, quantity)
SELECT r.id, i.id, v.qty
FROM (VALUES
  ('Choco Moist Cake', 'All-Purpose Flour', 250::numeric),
  ('Choco Moist Cake', 'Cocoa Powder', 80::numeric),
  ('Choco Moist Cake', 'White Sugar', 300::numeric),
  ('Choco Moist Cake', 'Eggs', 2::numeric),
  ('Choco Moist Cake', 'Evaporated Milk', 200::numeric),
  ('Choco Moist Cake', '8-inch Cake Box', 1::numeric)
) AS v(recipe_name, ingredient_name, qty)
JOIN public.recipes r ON r.name = v.recipe_name
JOIN public.ingredients i ON i.name = v.ingredient_name
ON CONFLICT (recipe_id, ingredient_id) DO NOTHING;

-- 4. Seed Recipe Ingredients: Butter Cake
INSERT INTO public.recipe_ingredients (recipe_id, ingredient_id, quantity)
SELECT r.id, i.id, v.qty
FROM (VALUES
  ('Butter Cake', 'All-Purpose Flour', 250::numeric),
  ('Butter Cake', 'Butter', 200::numeric),
  ('Butter Cake', 'White Sugar', 200::numeric),
  ('Butter Cake', 'Eggs', 4::numeric),
  ('Butter Cake', 'Fresh Milk', 120::numeric),
  ('Butter Cake', 'Baking Powder', 2::numeric)
) AS v(recipe_name, ingredient_name, qty)
JOIN public.recipes r ON r.name = v.recipe_name
JOIN public.ingredients i ON i.name = v.ingredient_name
ON CONFLICT (recipe_id, ingredient_id) DO NOTHING;

-- 5. Sample Pending Order: 3x Choco Moist Cake
DO $$
DECLARE
  v_order_id uuid;
  v_recipe_id uuid;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.orders WHERE customer_name = 'Sample Order — Maria Santos'
  ) THEN
    SELECT id INTO v_recipe_id FROM public.recipes WHERE name = 'Choco Moist Cake' LIMIT 1;

    IF v_recipe_id IS NOT NULL THEN
      INSERT INTO public.orders (customer_name, due_date, status, notes)
      VALUES (
        'Sample Order — Maria Santos',
        CURRENT_DATE + 2,
        'pending',
        'Classic moist finish, pick up by afternoon.'
      )
      RETURNING id INTO v_order_id;

      INSERT INTO public.order_items (order_id, recipe_id, quantity)
      VALUES (v_order_id, v_recipe_id, 3);
    END IF;
  END IF;
END;
$$;
