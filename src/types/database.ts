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
  ingredients_text: string | null;
  packaging_text: string | null;
  instructions: string | null;
  created_at: string;
}

export interface RecipeIngredient {
  id: string;
  recipe_id: string;
  ingredient_id: string;
  quantity?: number | null;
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
  category: string;
  used_in: string;
}

export interface CreateOrderInput {
  customer_name: string;
  due_date: string;
  notes?: string;
  items: { recipe_id: string; quantity: number }[];
}

export interface RecipeRowInput {
  measure: string;
  name: string;
}

export interface SaveRecipeInput {
  id?: string;
  name: string;
  base_yield: number;
  cook_time?: string;
  heat_setting?: string;
  instructions?: string;
  rows: RecipeRowInput[];
  packaging_rows: RecipeRowInput[];
}
