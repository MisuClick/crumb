import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { createSeedState, type LocalStoreState } from "@/lib/seed-data";
import type {
  CreateOrderInput,
  Ingredient,
  OrderStatus,
  OrderWithItems,
  RecipeWithIngredients,
  SaveRecipeInput,
  ShoppingListItem,
} from "@/types/database";

const LOCAL_STORE_KEY = "crumb-homebaker-demo-store-v1";

function generateId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function readLocalStore(): LocalStoreState {
  if (typeof window === "undefined") {
    return createSeedState();
  }
  try {
    const raw = window.localStorage.getItem(LOCAL_STORE_KEY);
    if (!raw) {
      const seed = createSeedState();
      window.localStorage.setItem(LOCAL_STORE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw) as LocalStoreState;
    if (!parsed || !Array.isArray(parsed.ingredients) || !Array.isArray(parsed.recipes)) {
      const seed = createSeedState();
      window.localStorage.setItem(LOCAL_STORE_KEY, JSON.stringify(seed));
      return seed;
    }
    return parsed;
  } catch {
    return createSeedState();
  }
}

function writeLocalStore(state: LocalStoreState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCAL_STORE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function resetLocalDemoStore(): void {
  if (typeof window === "undefined") return;
  writeLocalStore(createSeedState());
}

export async function getIngredients(): Promise<Ingredient[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("ingredients")
      .select("id, name, unit, category, stock_on_hand, updated_at")
      .order("category", { ascending: true })
      .order("name", { ascending: true });

    if (error) throw new Error(error.message);
    return (data ?? []).map((row) => ({
      ...row,
      stock_on_hand: Number(row.stock_on_hand),
    }));
  }

  const store = readLocalStore();
  return [...store.ingredients].sort((a, b) => {
    const catCmp = a.category.localeCompare(b.category);
    return catCmp !== 0 ? catCmp : a.name.localeCompare(b.name);
  });
}

export async function createIngredient(input: {
  name: string;
  unit: string;
  category: string;
  stock_on_hand?: number;
}): Promise<Ingredient> {
  const name = input.name.trim();
  const unit = input.unit.trim();
  const category = input.category.trim() || "Dry Goods";
  const stock_on_hand = Math.max(0, Number(input.stock_on_hand ?? 0) || 0);

  if (!name || !unit) {
    throw new Error("Ingredient name and unit are required.");
  }

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("ingredients")
      .insert({ name, unit, category, stock_on_hand })
      .select("id, name, unit, category, stock_on_hand, updated_at")
      .single();

    if (error) throw new Error(error.message);
    return { ...data, stock_on_hand: Number(data.stock_on_hand) };
  }

  const store = readLocalStore();
  const existing = store.ingredients.find(
    (ing) => ing.name.toLowerCase() === name.toLowerCase()
  );
  if (existing) {
    throw new Error(`An ingredient named "${existing.name}" already exists.`);
  }

  const created: Ingredient = {
    id: generateId(),
    name,
    unit,
    category,
    stock_on_hand,
    updated_at: new Date().toISOString(),
  };
  store.ingredients.push(created);
  writeLocalStore(store);
  return created;
}

export async function updateIngredientStock(
  ingredientId: string,
  stockOnHand: number
): Promise<Ingredient> {
  const cleanStock = Math.max(0, Number(stockOnHand) || 0);

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("ingredients")
      .update({ stock_on_hand: cleanStock })
      .eq("id", ingredientId)
      .select("id, name, unit, category, stock_on_hand, updated_at")
      .single();

    if (error) throw new Error(error.message);
    return { ...data, stock_on_hand: Number(data.stock_on_hand) };
  }

  const store = readLocalStore();
  const idx = store.ingredients.findIndex((i) => i.id === ingredientId);
  if (idx === -1) throw new Error("Ingredient not found.");
  store.ingredients[idx] = {
    ...store.ingredients[idx],
    stock_on_hand: cleanStock,
    updated_at: new Date().toISOString(),
  };
  writeLocalStore(store);
  return store.ingredients[idx];
}

export async function getRecipes(): Promise<RecipeWithIngredients[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("recipes")
      .select(
        `
        id, name, base_yield, cook_time, heat_setting, instructions, created_at,
        recipe_ingredients (
          id, recipe_id, ingredient_id, quantity,
          ingredient:ingredients (
            id, name, unit, category, stock_on_hand, updated_at
          )
        )
      `
      )
      .order("name", { ascending: true });

    if (error) throw new Error(error.message);

    return (data ?? []).map((recipe) => {
      const rawItems = Array.isArray(recipe.recipe_ingredients)
        ? recipe.recipe_ingredients
        : [];
      const mapped = rawItems
        .map((ri) => {
          const ing = Array.isArray(ri.ingredient)
            ? ri.ingredient[0]
            : ri.ingredient;
          if (!ing) return null;
          return {
            id: ri.id,
            recipe_id: ri.recipe_id,
            ingredient_id: ri.ingredient_id,
            quantity: Number(ri.quantity),
            ingredient: {
              ...ing,
              stock_on_hand: Number(ing.stock_on_hand),
            },
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null)
        .sort((a, b) => a.ingredient.name.localeCompare(b.ingredient.name));

      return {
        id: recipe.id,
        name: recipe.name,
        base_yield: Number(recipe.base_yield),
        cook_time: recipe.cook_time,
        heat_setting: recipe.heat_setting,
        instructions: recipe.instructions,
        created_at: recipe.created_at,
        recipe_ingredients: mapped,
      };
    });
  }

  const store = readLocalStore();
  const ingMap = new Map(store.ingredients.map((i) => [i.id, i]));

  return [...store.recipes]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((recipe) => ({
      ...recipe,
      recipe_ingredients: store.recipe_ingredients
        .filter((ri) => ri.recipe_id === recipe.id)
        .map((ri) => {
          const ingredient = ingMap.get(ri.ingredient_id);
          if (!ingredient) return null;
          return { ...ri, ingredient };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null)
        .sort((a, b) => a.ingredient.name.localeCompare(b.ingredient.name)),
    }));
}

export async function saveRecipe(input: SaveRecipeInput): Promise<RecipeWithIngredients> {
  const name = input.name.trim();
  const base_yield = Math.max(1, Math.round(Number(input.base_yield) || 1));
  const cook_time = input.cook_time?.trim() || null;
  const heat_setting = input.heat_setting?.trim() || null;
  const instructions = input.instructions?.trim() || null;

  if (!name) throw new Error("Recipe name is required.");
  if (input.ingredients.length === 0) {
    throw new Error("Add at least one ingredient to the recipe.");
  }

  // Resolve existing or inline new ingredients first, merging duplicates
  const resolvedMap = new Map<string, number>();

  if (isSupabaseConfigured && supabase) {
    const { data: allIngs, error: ingFetchErr } = await supabase
      .from("ingredients")
      .select("id, name");
    if (ingFetchErr) throw new Error(ingFetchErr.message);

    const existingByName = new Map(
      (allIngs ?? []).map((i) => [i.name.toLowerCase(), i.id])
    );

    for (const row of input.ingredients) {
      const qty = Number(row.quantity);
      if (!Number.isFinite(qty) || qty <= 0) {
        throw new Error("Each ingredient must have a quantity greater than 0.");
      }

      let ingredientId = row.ingredient_id;
      if (row.mode === "new") {
        const newName = row.new_name?.trim() ?? "";
        const newUnit = row.new_unit?.trim() ?? "";
        const newCategory = row.new_category?.trim() || "Dry Goods";
        if (!newName || !newUnit) {
          throw new Error("New inline ingredients need both a name and a unit.");
        }
        const matched = existingByName.get(newName.toLowerCase());
        if (matched) {
          ingredientId = matched;
        } else {
          const { data: created, error: createErr } = await supabase
            .from("ingredients")
            .insert({
              name: newName,
              unit: newUnit,
              category: newCategory,
              stock_on_hand: 0,
            })
            .select("id, name")
            .single();
          if (createErr) throw new Error(createErr.message);
          ingredientId = created.id;
          existingByName.set(created.name.toLowerCase(), created.id);
        }
      }

      if (!ingredientId) {
        throw new Error("Select an ingredient for every row.");
      }
      resolvedMap.set(ingredientId, (resolvedMap.get(ingredientId) ?? 0) + qty);
    }

    let recipeId = input.id;
    if (recipeId) {
      const { error: updErr } = await supabase
        .from("recipes")
        .update({ name, base_yield, cook_time, heat_setting, instructions })
        .eq("id", recipeId);
      if (updErr) throw new Error(updErr.message);

      const { error: delErr } = await supabase
        .from("recipe_ingredients")
        .delete()
        .eq("recipe_id", recipeId);
      if (delErr) throw new Error(delErr.message);
    } else {
      const { data: createdRecipe, error: insErr } = await supabase
        .from("recipes")
        .insert({ name, base_yield, cook_time, heat_setting, instructions })
        .select("id")
        .single();
      if (insErr) throw new Error(insErr.message);
      recipeId = createdRecipe.id;
    }

    const riPayload = Array.from(resolvedMap.entries()).map(
      ([ingredient_id, quantity]) => ({
        recipe_id: recipeId,
        ingredient_id,
        quantity,
      })
    );

    const { error: riErr } = await supabase
      .from("recipe_ingredients")
      .insert(riPayload);
    if (riErr) throw new Error(riErr.message);

    const recipes = await getRecipes();
    const saved = recipes.find((r) => r.id === recipeId);
    if (!saved) throw new Error("Failed to reload saved recipe.");
    return saved;
  }

  // Local demo store
  const store = readLocalStore();
  const duplicateRecipe = store.recipes.find(
    (r) => r.name.toLowerCase() === name.toLowerCase() && r.id !== input.id
  );
  if (duplicateRecipe) {
    throw new Error(`A recipe named "${duplicateRecipe.name}" already exists.`);
  }

  for (const row of input.ingredients) {
    const qty = Number(row.quantity);
    if (!Number.isFinite(qty) || qty <= 0) {
      throw new Error("Each ingredient must have a quantity greater than 0.");
    }

    let ingredientId = row.ingredient_id;
    if (row.mode === "new") {
      const newName = row.new_name?.trim() ?? "";
      const newUnit = row.new_unit?.trim() ?? "";
      const newCategory = row.new_category?.trim() || "Dry Goods";
      if (!newName || !newUnit) {
        throw new Error("New inline ingredients need both a name and a unit.");
      }
      const existing = store.ingredients.find(
        (i) => i.name.toLowerCase() === newName.toLowerCase()
      );
      if (existing) {
        ingredientId = existing.id;
      } else {
        const created: Ingredient = {
          id: generateId(),
          name: newName,
          unit: newUnit,
          category: newCategory,
          stock_on_hand: 0,
          updated_at: new Date().toISOString(),
        };
        store.ingredients.push(created);
        ingredientId = created.id;
      }
    }

    if (!ingredientId) {
      throw new Error("Select an ingredient for every row.");
    }
    resolvedMap.set(ingredientId, (resolvedMap.get(ingredientId) ?? 0) + qty);
  }

  let recipeId = input.id;
  if (recipeId) {
    const idx = store.recipes.findIndex((r) => r.id === recipeId);
    if (idx === -1) throw new Error("Recipe not found.");
    store.recipes[idx] = {
      ...store.recipes[idx],
      name,
      base_yield,
      cook_time,
      heat_setting,
      instructions,
    };
    store.recipe_ingredients = store.recipe_ingredients.filter(
      (ri) => ri.recipe_id !== recipeId
    );
  } else {
    recipeId = generateId();
    store.recipes.push({
      id: recipeId,
      name,
      base_yield,
      cook_time,
      heat_setting,
      instructions,
      created_at: new Date().toISOString(),
    });
  }

  for (const [ingredient_id, quantity] of resolvedMap.entries()) {
    store.recipe_ingredients.push({
      id: generateId(),
      recipe_id: recipeId,
      ingredient_id,
      quantity,
    });
  }

  writeLocalStore(store);
  const recipes = await getRecipes();
  const saved = recipes.find((r) => r.id === recipeId);
  if (!saved) throw new Error("Failed to reload saved recipe.");
  return saved;
}

export async function deleteRecipe(recipeId: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from("recipes").delete().eq("id", recipeId);
    if (error) {
      if (error.code === "23503") {
        throw new Error(
          "This recipe is attached to an existing order and cannot be deleted."
        );
      }
      throw new Error(error.message);
    }
    return;
  }

  const store = readLocalStore();
  const usedInOrder = store.order_items.some((oi) => oi.recipe_id === recipeId);
  if (usedInOrder) {
    throw new Error(
      "This recipe is attached to an existing order and cannot be deleted."
    );
  }

  store.recipes = store.recipes.filter((r) => r.id !== recipeId);
  store.recipe_ingredients = store.recipe_ingredients.filter(
    (ri) => ri.recipe_id !== recipeId
  );
  writeLocalStore(store);
}

export async function getOrders(): Promise<OrderWithItems[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("orders")
      .select(
        `
        id, customer_name, due_date, status, notes, created_at,
        order_items (
          id, order_id, recipe_id, quantity,
          recipe:recipes (
            id, name, base_yield, cook_time, heat_setting
          )
        )
      `
      )
      .order("due_date", { ascending: true })
      .order("created_at", { ascending: true });

    if (error) throw new Error(error.message);

    return (data ?? []).map((order) => {
      const rawItems = Array.isArray(order.order_items) ? order.order_items : [];
      const mapped = rawItems
        .map((oi) => {
          const rec = Array.isArray(oi.recipe) ? oi.recipe[0] : oi.recipe;
          if (!rec) return null;
          return {
            id: oi.id,
            order_id: oi.order_id,
            recipe_id: oi.recipe_id,
            quantity: Number(oi.quantity),
            recipe: {
              ...rec,
              base_yield: Number(rec.base_yield),
            },
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);

      return {
        id: order.id,
        customer_name: order.customer_name,
        due_date: order.due_date,
        status: order.status as OrderStatus,
        notes: order.notes,
        created_at: order.created_at,
        order_items: mapped,
      };
    });
  }

  const store = readLocalStore();
  const recMap = new Map(store.recipes.map((r) => [r.id, r]));

  return [...store.orders]
    .sort((a, b) => {
      const dateCmp = a.due_date.localeCompare(b.due_date);
      return dateCmp !== 0 ? dateCmp : a.created_at.localeCompare(b.created_at);
    })
    .map((order) => ({
      ...order,
      order_items: store.order_items
        .filter((oi) => oi.order_id === order.id)
        .map((oi) => {
          const recipe = recMap.get(oi.recipe_id);
          if (!recipe) return null;
          return {
            ...oi,
            recipe: {
              id: recipe.id,
              name: recipe.name,
              base_yield: recipe.base_yield,
              cook_time: recipe.cook_time,
              heat_setting: recipe.heat_setting,
            },
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null),
    }));
}

export async function createOrder(input: CreateOrderInput): Promise<OrderWithItems> {
  const customer_name = input.customer_name.trim();
  const due_date = input.due_date.trim();
  const notes = input.notes?.trim() || null;

  if (!customer_name) throw new Error("Customer name is required.");
  if (!due_date) throw new Error("Due date is required.");
  if (input.items.length === 0) {
    throw new Error("Add at least one recipe to this order.");
  }

  // Merge duplicate recipes within the same order for clean display
  const merged = new Map<string, number>();
  for (const item of input.items) {
    const qty = Number(item.quantity);
    if (!item.recipe_id) throw new Error("Choose a recipe for each line item.");
    if (!Number.isFinite(qty) || qty <= 0) {
      throw new Error("Each recipe quantity must be greater than 0.");
    }
    merged.set(item.recipe_id, (merged.get(item.recipe_id) ?? 0) + qty);
  }

  if (isSupabaseConfigured && supabase) {
    const { data: order, error: orderErr } = await supabase
      .from("orders")
      .insert({
        customer_name,
        due_date,
        status: "pending",
        notes,
      })
      .select("id")
      .single();

    if (orderErr) throw new Error(orderErr.message);

    const itemsPayload = Array.from(merged.entries()).map(
      ([recipe_id, quantity]) => ({
        order_id: order.id,
        recipe_id,
        quantity,
      })
    );

    const { error: itemsErr } = await supabase
      .from("order_items")
      .insert(itemsPayload);
    if (itemsErr) throw new Error(itemsErr.message);

    const orders = await getOrders();
    const created = orders.find((o) => o.id === order.id);
    if (!created) throw new Error("Failed to reload created order.");
    return created;
  }

  const store = readLocalStore();
  const orderId = generateId();
  store.orders.push({
    id: orderId,
    customer_name,
    due_date,
    status: "pending",
    notes,
    created_at: new Date().toISOString(),
  });

  for (const [recipe_id, quantity] of merged.entries()) {
    store.order_items.push({
      id: generateId(),
      order_id: orderId,
      recipe_id,
      quantity,
    });
  }

  writeLocalStore(store);
  const orders = await getOrders();
  const created = orders.find((o) => o.id === orderId);
  if (!created) throw new Error("Failed to reload created order.");
  return created;
}

export async function updateOrderStatus(
  orderId: string,
  status: OrderStatus
): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase
      .from("orders")
      .update({ status })
      .eq("id", orderId);
    if (error) throw new Error(error.message);
    return;
  }

  const store = readLocalStore();
  const idx = store.orders.findIndex((o) => o.id === orderId);
  if (idx === -1) throw new Error("Order not found.");
  store.orders[idx] = { ...store.orders[idx], status };
  writeLocalStore(store);
}

export async function deleteOrder(orderId: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from("orders").delete().eq("id", orderId);
    if (error) throw new Error(error.message);
    return;
  }

  const store = readLocalStore();
  store.orders = store.orders.filter((o) => o.id !== orderId);
  store.order_items = store.order_items.filter((oi) => oi.order_id !== orderId);
  writeLocalStore(store);
}

export async function getShoppingList(): Promise<ShoppingListItem[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("shopping_list_view")
      .select(
        "ingredient_id, name, unit, category, total_needed, stock_on_hand, to_buy"
      )
      .order("category", { ascending: true })
      .order("name", { ascending: true });

    if (error) throw new Error(error.message);
    return (data ?? []).map((row) => ({
      ingredient_id: row.ingredient_id,
      name: row.name,
      unit: row.unit,
      category: row.category,
      total_needed: Number(row.total_needed),
      stock_on_hand: Number(row.stock_on_hand),
      to_buy: Number(row.to_buy),
    }));
  }

  // Exact SQL shopping_list_view equivalent for local demo mode
  const store = readLocalStore();
  const pendingOrderIds = new Set(
    store.orders.filter((o) => o.status === "pending").map((o) => o.id)
  );
  const ingMap = new Map(store.ingredients.map((i) => [i.id, i]));
  const totals = new Map<string, number>();

  for (const oi of store.order_items) {
    if (!pendingOrderIds.has(oi.order_id)) continue;
    const recipeIngs = store.recipe_ingredients.filter(
      (ri) => ri.recipe_id === oi.recipe_id
    );
    for (const ri of recipeIngs) {
      totals.set(
        ri.ingredient_id,
        (totals.get(ri.ingredient_id) ?? 0) + ri.quantity * oi.quantity
      );
    }
  }

  const rows: ShoppingListItem[] = [];
  for (const [ingredient_id, total_needed] of totals.entries()) {
    const ing = ingMap.get(ingredient_id);
    if (!ing) continue;
    rows.push({
      ingredient_id,
      name: ing.name,
      unit: ing.unit,
      category: ing.category,
      total_needed,
      stock_on_hand: ing.stock_on_hand,
      to_buy: Math.max(total_needed - ing.stock_on_hand, 0),
    });
  }

  return rows.sort((a, b) => {
    const catCmp = a.category.localeCompare(b.category);
    return catCmp !== 0 ? catCmp : a.name.localeCompare(b.name);
  });
}
