-- Homebaker Order & Ingredient Aggregator Schema
-- Run this script in the Supabase SQL Editor.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Ingredients
CREATE TABLE IF NOT EXISTS public.ingredients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  unit text NOT NULL,
  category text NOT NULL DEFAULT 'Dry Goods',
  stock_on_hand numeric NOT NULL DEFAULT 0 CHECK (stock_on_hand >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_ingredients_updated_at ON public.ingredients;
CREATE TRIGGER trg_ingredients_updated_at
  BEFORE UPDATE ON public.ingredients
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 2. Recipes
CREATE TABLE IF NOT EXISTS public.recipes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  base_yield int NOT NULL DEFAULT 1 CHECK (base_yield >= 1),
  cook_time text,
  heat_setting text,
  ingredients_text text,
  packaging_text text,
  instructions text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 3. Recipe Ingredients (shopping tag join table)
CREATE TABLE IF NOT EXISTS public.recipe_ingredients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipe_id uuid NOT NULL REFERENCES public.recipes(id) ON DELETE CASCADE,
  ingredient_id uuid NOT NULL REFERENCES public.ingredients(id) ON DELETE CASCADE,
  quantity numeric,
  UNIQUE (recipe_id, ingredient_id)
);

-- 4. Orders
CREATE TABLE IF NOT EXISTS public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_name text NOT NULL,
  due_date date NOT NULL,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'baking', 'completed', 'cancelled')),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 5. Order Items (join table)
CREATE TABLE IF NOT EXISTS public.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  recipe_id uuid NOT NULL REFERENCES public.recipes(id) ON DELETE RESTRICT,
  quantity numeric NOT NULL CHECK (quantity > 0)
);

-- Useful indexes
CREATE INDEX IF NOT EXISTS idx_orders_status_due_date ON public.orders(status, due_date);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON public.order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_recipe_id ON public.order_items(recipe_id);
CREATE INDEX IF NOT EXISTS idx_recipe_ingredients_recipe_id ON public.recipe_ingredients(recipe_id);
CREATE INDEX IF NOT EXISTS idx_recipe_ingredients_ingredient_id ON public.recipe_ingredients(ingredient_id);

-- 6. Shopping List View (distinct ingredients + pending recipe multipliers)
CREATE OR REPLACE VIEW public.shopping_list_view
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

-- Note on Row Level Security (RLS):
-- If you use this app as a personal single-baker tool without Supabase Auth,
-- ensure anon access is appropriately configured in your Supabase project,
-- OR enable Supabase Auth and replace these policies with auth.uid()-scoped rules.
ALTER TABLE public.ingredients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recipes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recipe_ingredients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read/write ingredients" ON public.ingredients;
CREATE POLICY "Allow public read/write ingredients"
  ON public.ingredients FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public read/write recipes" ON public.recipes;
CREATE POLICY "Allow public read/write recipes"
  ON public.recipes FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public read/write recipe_ingredients" ON public.recipe_ingredients;
CREATE POLICY "Allow public read/write recipe_ingredients"
  ON public.recipe_ingredients FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public read/write orders" ON public.orders;
CREATE POLICY "Allow public read/write orders"
  ON public.orders FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public read/write order_items" ON public.order_items;
CREATE POLICY "Allow public read/write order_items"
  ON public.order_items FOR ALL USING (true) WITH CHECK (true);
