# Crumb — Homebaker Order & Ingredient Aggregator PWA

A mobile-first Progressive Web App built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Lucide React**, and **Supabase**.

## Features

- **Orders Dashboard (`/`)**: Pending order queue sorted by due date, one-tap status progression (`pending` → `baking` → `completed`), status filter pills, and an **Add Order** modal that stacks multiple saved recipes with batch multipliers.
- **Shopping List (`/shopping-list`)**: Aggregates ingredients from all `pending` orders via the `shopping_list_view` SQL view, grouped by category (`Dry Goods`, `Dairy & Eggs`, `Packaging`), highlighting `to_buy` with `total_needed` and `stock_on_hand` subtext, plus persistent `localStorage` checkboxes and a quick **Copy** button.
- **Recipes & Inventory (`/recipes`)**:
  - **Recipes Tab**: Expandable cards with base yield, cooking time (`Clock`), and fire/heat setting (`Flame`) badges, full ingredient list, instructions, and an **Add / Edit Recipe** modal with an inline dynamic ingredient builder (choose an existing ingredient **or** create a new one inline).
  - **Inventory Tab**: Ingredients grouped by category with inline controls to update `stock_on_hand` (automatically reflected on the Shopping List).

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Create a Supabase project and run the SQL scripts in the Supabase SQL Editor:
   - First: [`supabase/schema.sql`](./supabase/schema.sql)
   - Second: [`supabase/seed.sql`](./supabase/seed.sql)

3. Configure environment variables:
   ```bash
   cp .env.example .env.local
   ```
   Fill in `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.

   > Without `.env.local` configured, the app automatically runs in local **Demo Mode** using browser `localStorage` pre-seeded with the exact sample recipes and order from `supabase/seed.sql`.

4. Run locally:
   ```bash
   npm run dev
   ```

## Scripts

- `npm run dev` — start development server
- `npm run build` — production build
- `npm run start` — run production server
- `npm run lint` — ESLint checks
- `npm run typecheck` — TypeScript checks
