"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { BookOpen, Boxes, Loader2, Plus } from "lucide-react";
import { AppHeader } from "@/components/AppHeader";
import { Toast, type ToastMessage } from "@/components/Toast";
import { RecipeCard } from "@/components/recipes/RecipeCard";
import { RecipeFormModal } from "@/components/recipes/RecipeFormModal";
import { InventoryPanel } from "@/components/recipes/InventoryPanel";
import {
  createIngredient,
  deleteIngredient,
  deleteRecipe,
  getIngredients,
  getRecipes,
  saveRecipe,
  updateIngredient,
  updateIngredientStock,
} from "@/lib/data";
import type {
  Ingredient,
  RecipeWithIngredients,
  SaveRecipeInput,
} from "@/types/database";

type ActiveTab = "recipes" | "inventory";

export function RecipesManager() {
  const searchParams = useSearchParams();
  const initialTab: ActiveTab =
    searchParams.get("tab") === "inventory" ? "inventory" : "recipes";

  const [tab, setTab] = useState<ActiveTab>(initialTab);
  const [recipes, setRecipes] = useState<RecipeWithIngredients[]>([]);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRecipe, setEditingRecipe] =
    useState<RecipeWithIngredients | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = useCallback(
    (text: string, tone: "success" | "error" = "success") => {
      setToast({ id: Date.now(), text, tone });
    },
    []
  );

  const loadData = useCallback(async () => {
    setError(null);
    try {
      const [recData, ingData] = await Promise.all([
        getRecipes(),
        getIngredients(),
      ]);
      setRecipes(recData);
      setIngredients(ingData);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load recipes & pantry."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleOpenAdd = () => {
    setEditingRecipe(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (recipe: RecipeWithIngredients) => {
    setEditingRecipe(recipe);
    setModalOpen(true);
  };

  const handleSaveRecipe = async (input: SaveRecipeInput) => {
    await saveRecipe(input);
    await loadData();
    showToast(input.id ? `Updated "${input.name}"` : `Added "${input.name}"`);
  };

  const handleDeleteRecipe = async (recipe: RecipeWithIngredients) => {
    if (!window.confirm(`Delete recipe "${recipe.name}"?`)) return;
    try {
      await deleteRecipe(recipe.id);
      await loadData();
      showToast(`Deleted "${recipe.name}"`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not delete recipe.",
        "error"
      );
    }
  };

  const handleUpdateStock = async (
    ingredientId: string,
    stockOnHand: number
  ) => {
    try {
      const updated = await updateIngredientStock(ingredientId, stockOnHand);
      setIngredients((prev) =>
        prev.map((i) => (i.id === ingredientId ? updated : i))
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not update stock.",
        "error"
      );
    }
  };

  const handleCreateIngredient = async (input: {
    name: string;
    unit: string;
    category: string;
    stock_on_hand: number;
  }) => {
    const created = await createIngredient(input);
    setIngredients((prev) =>
      [...prev, created].sort((a, b) => {
        const cmp = a.category.localeCompare(b.category);
        return cmp !== 0 ? cmp : a.name.localeCompare(b.name);
      })
    );
    showToast(`Added "${created.name}"`);
  };

  const handleUpdateIngredient = async (
    ingredientId: string,
    input: {
      name: string;
      unit: string;
      category: string;
      stock_on_hand: number;
    }
  ) => {
    const updated = await updateIngredient(ingredientId, input);
    await loadData();
    showToast(`Updated "${updated.name}"`);
  };

  const handleDeleteIngredient = async (ingredientId: string) => {
    const target = ingredients.find((i) => i.id === ingredientId);
    await deleteIngredient(ingredientId);
    await loadData();
    showToast(
      target ? `Deleted "${target.name}"` : "Ingredient deleted"
    );
  };

  const usedByRecipeNames = useMemo(() => {
    const map: Record<string, string[]> = {};
    for (const recipe of recipes) {
      for (const ri of recipe.recipe_ingredients) {
        if (!map[ri.ingredient_id]) map[ri.ingredient_id] = [];
        if (!map[ri.ingredient_id].includes(recipe.name)) {
          map[ri.ingredient_id].push(recipe.name);
        }
      }
    }
    return map;
  }, [recipes]);

  return (
    <>
      <AppHeader
        title="Recipes & Pantry"
        subtitle="Manage formulas, oven settings & stock"
        action={
          tab === "recipes" ? (
            <button
              type="button"
              onClick={handleOpenAdd}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-terracotta px-4 text-sm font-semibold text-white shadow-xs transition-all hover:bg-terracotta-dark active:scale-[0.98]"
            >
              <Plus className="h-4 w-4" strokeWidth={2.5} />
              <span>Recipe</span>
            </button>
          ) : null
        }
      />

      <main className="mx-auto max-w-2xl space-y-4 px-4 pt-4">
        {/* Clean Two-Tab Switcher */}
        <div
          role="tablist"
          aria-label="Recipes and Inventory tabs"
          className="grid grid-cols-2 gap-1.5 rounded-2xl border border-border-warm bg-surface-muted/70 p-1"
        >
          <button
            role="tab"
            type="button"
            aria-selected={tab === "recipes"}
            onClick={() => setTab("recipes")}
            className={`inline-flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition-all ${
              tab === "recipes"
                ? "bg-surface text-cocoa shadow-xs"
                : "text-cocoa-soft hover:text-cocoa"
            }`}
          >
            <BookOpen className="h-4 w-4 text-terracotta" />
            <span>Recipes</span>
            <span className="rounded-full bg-cream px-1.5 py-0.5 text-[10px] font-bold text-cocoa-soft">
              {recipes.length}
            </span>
          </button>

          <button
            role="tab"
            type="button"
            aria-selected={tab === "inventory"}
            onClick={() => setTab("inventory")}
            className={`inline-flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition-all ${
              tab === "inventory"
                ? "bg-surface text-cocoa shadow-xs"
                : "text-cocoa-soft hover:text-cocoa"
            }`}
          >
            <Boxes className="h-4 w-4 text-terracotta" />
            <span>Inventory</span>
            <span className="rounded-full bg-cream px-1.5 py-0.5 text-[10px] font-bold text-cocoa-soft">
              {ingredients.length}
            </span>
          </button>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-border-warm bg-surface py-16 text-cocoa-soft">
            <Loader2 className="h-6 w-6 animate-spin text-terracotta" />
            <p className="mt-2 text-sm">Loading kitchen book...</p>
          </div>
        ) : error ? (
          <div className="rounded-3xl border border-red-200 bg-red-50 p-5 text-center text-sm text-red-900">
            <p className="font-semibold">Couldn&apos;t load data</p>
            <p className="mt-1 text-xs text-red-700">{error}</p>
            <button
              type="button"
              onClick={() => void loadData()}
              className="mt-3 rounded-xl bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800"
            >
              Retry
            </button>
          </div>
        ) : tab === "recipes" ? (
          recipes.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-border-warm bg-surface/70 px-6 py-14 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-terracotta-soft text-terracotta">
                <BookOpen className="h-6 w-6" />
              </span>
              <h2 className="mt-3 text-base font-semibold text-cocoa">
                No recipes yet
              </h2>
              <p className="mt-1 max-w-xs text-xs text-cocoa-soft">
                Save your signature cakes and pastries with oven temperatures
                and exact ingredient quantities.
              </p>
              <button
                type="button"
                onClick={handleOpenAdd}
                className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-terracotta px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-terracotta-dark"
              >
                <Plus className="h-3.5 w-3.5" />
                Add First Recipe
              </button>
            </div>
          ) : (
            <section className="space-y-3">
              {recipes.map((recipe) => (
                <RecipeCard
                  key={recipe.id}
                  recipe={recipe}
                  onEdit={handleOpenEdit}
                  onDelete={handleDeleteRecipe}
                />
              ))}
            </section>
          )
        ) : (
          <InventoryPanel
            ingredients={ingredients}
            usedByRecipeNames={usedByRecipeNames}
            onUpdateStock={handleUpdateStock}
            onCreateIngredient={handleCreateIngredient}
            onUpdateIngredient={handleUpdateIngredient}
            onDeleteIngredient={handleDeleteIngredient}
          />
        )}
      </main>

      <RecipeFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        editingRecipe={editingRecipe}
        ingredients={ingredients}
        onSubmit={handleSaveRecipe}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </>
  );
}
