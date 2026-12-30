export type OrderStatus = "pending" | "baking" | "completed" | "cancelled";

export type DefaultCategory = "Dry Goods" | "Dairy & Eggs" | "Packaging";

export interface Ingredient {
  id: string;
  name: string;
  unit: string;
  category: string;
  stock_on_hand: number;
  updated_at: string;
}

export interface Recipe {
  id: string;
  name: string;
  base_yield: number;
  cook_time: string | null;
  heat_setting: string | null;
  instructions: string | null;
  created_at: string;
}

export interface RecipeIngredient {
  id: string;
  recipe_id: string;
  ingredient_id: string;
  quantity: number;
  ingredient?: Ingredient;
}

export interface RecipeWithIngredients extends Recipe {
  recipe_ingredients: (RecipeIngredient & { ingredient: Ingredient })[];
}

export interface Order {
  id: string;
  customer_name: string;
  due_date: string;
  status: OrderStatus;
  notes: string | null;
  created_at: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  recipe_id: string;
  quantity: number;
  recipe?: Pick<Recipe, "id" | "name" | "base_yield" | "cook_time" | "heat_setting">;
}

export interface OrderWithItems extends Order {
  order_items: (OrderItem & {
    recipe: Pick<Recipe, "id" | "name" | "base_yield" | "cook_time" | "heat_setting">;
  })[];
}

export interface ShoppingListItem {
  ingredient_id: string;
  name: string;
  unit: string;
  category: string;
  total_needed: number;
  stock_on_hand: number;
  to_buy: number;
}

export interface CreateOrderInput {
  customer_name: string;
  due_date: string;
  notes?: string;
  items: { recipe_id: string; quantity: number }[];
}

export interface RecipeIngredientInput {
  mode: "existing" | "new";
  ingredient_id?: string;
  new_name?: string;
  new_unit?: string;
  new_category?: string;
  quantity: number;
}

export interface SaveRecipeInput {
  id?: string;
  name: string;
  base_yield: number;
  cook_time?: string;
  heat_setting?: string;
  instructions?: string;
  ingredients: RecipeIngredientInput[];
}
