import { getRelativeISO } from "@/lib/constants";
import type {
  Ingredient,
  Order,
  OrderItem,
  Recipe,
  RecipeIngredient,
} from "@/types/database";

export interface LocalStoreState {
  ingredients: Ingredient[];
  recipes: Recipe[];
  recipe_ingredients: RecipeIngredient[];
  orders: Order[];
  order_items: OrderItem[];
}

export function createSeedState(): LocalStoreState {
  const now = new Date().toISOString();

  const ingredients: Ingredient[] = [
    {
      id: "ing-flour",
      name: "All-Purpose Flour",
      unit: "g",
      category: "Dry Goods",
      stock_on_hand: 0,
      updated_at: now,
    },
    {
      id: "ing-cocoa",
      name: "Cocoa Powder",
      unit: "g",
      category: "Dry Goods",
      stock_on_hand: 0,
      updated_at: now,
    },
    {
      id: "ing-sugar",
      name: "White Sugar",
      unit: "g",
      category: "Dry Goods",
      stock_on_hand: 0,
      updated_at: now,
    },
    {
      id: "ing-baking-powder",
      name: "Baking Powder",
      unit: "tsp",
      category: "Dry Goods",
      stock_on_hand: 0,
      updated_at: now,
    },
    {
      id: "ing-eggs",
      name: "Eggs",
      unit: "pcs",
      category: "Dairy & Eggs",
      stock_on_hand: 0,
      updated_at: now,
    },
    {
      id: "ing-evap-milk",
      name: "Evaporated Milk",
      unit: "ml",
      category: "Dairy & Eggs",
      stock_on_hand: 0,
      updated_at: now,
    },
    {
      id: "ing-butter",
      name: "Butter",
      unit: "g",
      category: "Dairy & Eggs",
      stock_on_hand: 0,
      updated_at: now,
    },
    {
      id: "ing-fresh-milk",
      name: "Fresh Milk",
      unit: "ml",
      category: "Dairy & Eggs",
      stock_on_hand: 0,
      updated_at: now,
    },
    {
      id: "ing-cake-box",
      name: "8-inch Cake Box",
      unit: "pc",
      category: "Packaging",
      stock_on_hand: 0,
      updated_at: now,
    },
  ];

  const recipes: Recipe[] = [
    {
      id: "rec-choco-moist",
      name: "Choco Moist Cake",
      base_yield: 1,
      cook_time: "35-40 mins",
      heat_setting: "180°C (350°F)",
      ingredients_text:
        "250g all-purpose flour\n80g cocoa powder\n300g white sugar\n2 large eggs\n200ml evaporated milk",
      packaging_text: "1x 8-inch cake box",
      instructions:
        "1. Preheat oven to 180°C (350°F) and line an 8-inch round pan.\n2. Whisk together all-purpose flour, cocoa powder, and white sugar in a large bowl.\n3. Add eggs and evaporated milk; whisk until smooth and glossy.\n4. Pour batter into the lined pan and bake for 35-40 mins until a toothpick comes out with a few moist crumbs.\n5. Cool completely before transferring into an 8-inch cake box.",
      created_at: now,
    },
    {
      id: "rec-butter-cake",
      name: "Butter Cake",
      base_yield: 1,
      cook_time: "45 mins",
      heat_setting: "175°C / Medium fire",
      ingredients_text:
        "250g all-purpose flour\n200g butter\n200g white sugar\n4 large eggs\n120ml fresh milk\n2 tsp baking powder",
      packaging_text: null,
      instructions:
        "1. Preheat oven to 175°C (medium fire) and grease an 8-inch cake tin.\n2. Cream softened butter and white sugar until pale and fluffy.\n3. Beat in eggs one at a time, scraping down the bowl between additions.\n4. Sift together all-purpose flour and baking powder.\n5. Alternate folding dry ingredients and fresh milk into the batter until just combined.\n6. Bake for 45 mins until golden brown and springy to the touch.",
      created_at: now,
    },
  ];

  const recipe_ingredients: RecipeIngredient[] = [
    // Choco Moist Cake
    { id: "ri-1", recipe_id: "rec-choco-moist", ingredient_id: "ing-flour", quantity: null },
    { id: "ri-2", recipe_id: "rec-choco-moist", ingredient_id: "ing-cocoa", quantity: null },
    { id: "ri-3", recipe_id: "rec-choco-moist", ingredient_id: "ing-sugar", quantity: null },
    { id: "ri-4", recipe_id: "rec-choco-moist", ingredient_id: "ing-eggs", quantity: null },
    { id: "ri-5", recipe_id: "rec-choco-moist", ingredient_id: "ing-evap-milk", quantity: null },
    { id: "ri-6", recipe_id: "rec-choco-moist", ingredient_id: "ing-cake-box", quantity: null },
    // Butter Cake
    { id: "ri-7", recipe_id: "rec-butter-cake", ingredient_id: "ing-flour", quantity: null },
    { id: "ri-8", recipe_id: "rec-butter-cake", ingredient_id: "ing-butter", quantity: null },
    { id: "ri-9", recipe_id: "rec-butter-cake", ingredient_id: "ing-sugar", quantity: null },
    { id: "ri-10", recipe_id: "rec-butter-cake", ingredient_id: "ing-eggs", quantity: null },
    { id: "ri-11", recipe_id: "rec-butter-cake", ingredient_id: "ing-fresh-milk", quantity: null },
    { id: "ri-12", recipe_id: "rec-butter-cake", ingredient_id: "ing-baking-powder", quantity: null },
  ];

  const orders: Order[] = [
    {
      id: "ord-sample-1",
      customer_name: "Sample Order — Maria Santos",
      due_date: getRelativeISO(2),
      status: "pending",
      notes: "Classic moist finish, pick up by afternoon.",
      created_at: now,
    },
  ];

  const order_items: OrderItem[] = [
    {
      id: "oi-sample-1",
      order_id: "ord-sample-1",
      recipe_id: "rec-choco-moist",
      quantity: 3,
    },
  ];

  return {
    ingredients,
    recipes,
    recipe_ingredients,
    orders,
    order_items,
  };
}
