-- Migration: Add packaging_text column to recipes
-- Run this script once in the Supabase SQL Editor.

ALTER TABLE public.recipes
  ADD COLUMN IF NOT EXISTS packaging_text text;

-- Optional: move starter cake box line from ingredients_text into packaging_text
UPDATE public.recipes
SET
  packaging_text = '1x 8-inch cake box',
  ingredients_text = trim(
    both E'\n' from regexp_replace(ingredients_text, E'(^|\\n)[^\\n]*cake box[^\\n]*', '', 'gi')
  )
WHERE name = 'Choco Moist Cake'
  AND packaging_text IS NULL
  AND ingredients_text ILIKE '%cake box%';
