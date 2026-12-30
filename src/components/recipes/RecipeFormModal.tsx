"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Plus, Trash2, Sparkles, Clock, Flame } from "lucide-react";
import { Modal } from "@/components/Modal";
import { COMMON_UNITS, DEFAULT_CATEGORIES } from "@/lib/constants";
import type {
  Ingredient,
  RecipeWithIngredients,
  SaveRecipeInput,
} from "@/types/database";

interface IngredientBuilderRow {
  rowId: string;
  mode: "existing" | "new";
  ingredient_id: string;
  new_name: string;
  new_unit: string;
  new_category: string;
  quantity: string;
}

interface RecipeFormModalProps {
  open: boolean;
  onClose: () => void;
  editingRecipe: RecipeWithIngredients | null;
  ingredients: Ingredient[];
  onSubmit: (input: SaveRecipeInput) => Promise<void>;
}

function makeEmptyRow(
  ingredients: Ingredient[],
  preferredMode?: "existing" | "new"
): IngredientBuilderRow {
  const mode = preferredMode ?? (ingredients.length > 0 ? "existing" : "new");
  return {
    rowId: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    mode,
    ingredient_id: ingredients[0]?.id ?? "",
    new_name: "",
    new_unit: "g",
    new_category: "Dry Goods",
    quantity: "",
  };
}

export function RecipeFormModal({
  open,
  onClose,
  editingRecipe,
  ingredients,
  onSubmit,
}: RecipeFormModalProps) {
  const [name, setName] = useState("");
  const [baseYield, setBaseYield] = useState("1");
  const [cookTime, setCookTime] = useState("");
  const [heatSetting, setHeatSetting] = useState("");
  const [instructions, setInstructions] = useState("");
  const [rows, setRows] = useState<IngredientBuilderRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);

    if (editingRecipe) {
      setName(editingRecipe.name);
      setBaseYield(String(editingRecipe.base_yield));
      setCookTime(editingRecipe.cook_time ?? "");
      setHeatSetting(editingRecipe.heat_setting ?? "");
      setInstructions(editingRecipe.instructions ?? "");
      setRows(
        editingRecipe.recipe_ingredients.map((ri) => ({
          rowId: ri.id,
          mode: "existing",
          ingredient_id: ri.ingredient_id,
          new_name: "",
          new_unit: "g",
          new_category: "Dry Goods",
          quantity: String(ri.quantity),
        }))
      );
    } else {
      setName("");
      setBaseYield("1");
      setCookTime("");
      setHeatSetting("");
      setInstructions("");
      setRows([makeEmptyRow(ingredients)]);
    }
  }, [open, editingRecipe, ingredients]);

  const updateRow = (
    rowId: string,
    patch: Partial<IngredientBuilderRow>
  ) => {
    setRows((prev) =>
      prev.map((row) => (row.rowId === rowId ? { ...row, ...patch } : row))
    );
  };

  const removeRow = (rowId: string) => {
    setRows((prev) => prev.filter((row) => row.rowId !== rowId));
  };

  const addRow = (mode?: "existing" | "new") => {
    setRows((prev) => [...prev, makeEmptyRow(ingredients, mode)]);
  };

  const getSelectedUnit = (ingredientId: string) => {
    return ingredients.find((i) => i.id === ingredientId)?.unit ?? "";
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError("Recipe name is required.");
      return;
    }
    if (rows.length === 0) {
      setError("Add at least one ingredient row.");
      return;
    }

    const parsedIngredients = rows.map((row) => ({
      mode: row.mode,
      ingredient_id: row.mode === "existing" ? row.ingredient_id : undefined,
      new_name: row.mode === "new" ? row.new_name.trim() : undefined,
      new_unit: row.mode === "new" ? row.new_unit.trim() : undefined,
      new_category: row.mode === "new" ? row.new_category : undefined,
      quantity: Number(row.quantity),
    }));

    for (const ing of parsedIngredients) {
      if (!Number.isFinite(ing.quantity) || ing.quantity <= 0) {
        setError("Every ingredient row needs a quantity greater than 0.");
        return;
      }
      if (ing.mode === "existing" && !ing.ingredient_id) {
        setError("Select an existing ingredient or switch the row to New.");
        return;
      }
      if (ing.mode === "new" && (!ing.new_name || !ing.new_unit)) {
        setError("Inline new ingredients need both a name and a unit.");
        return;
      }
    }

    setSubmitting(true);
    try {
      await onSubmit({
        id: editingRecipe?.id,
        name: name.trim(),
        base_yield: Math.max(1, Math.round(Number(baseYield) || 1)),
        cook_time: cookTime.trim() || undefined,
        heat_setting: heatSetting.trim() || undefined,
        instructions: instructions.trim() || undefined,
        ingredients: parsedIngredients,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save recipe.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingRecipe ? "Edit Recipe" : "Add New Recipe"}
      description="Pick saved ingredients or create new ones inline for a single batch."
      maxWidthClass="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
            {error}
          </div>
        )}

        {/* Recipe Core Info */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label
              htmlFor="recipe-name"
              className="mb-1 block text-xs font-semibold uppercase tracking-wide text-cocoa-soft"
            >
              Recipe Name *
            </label>
            <input
              id="recipe-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Banana Walnut Loaf"
              className="w-full rounded-xl border border-border-warm bg-cream/60 px-3.5 py-2.5 text-sm text-cocoa placeholder:text-cocoa-muted focus:border-terracotta focus:bg-surface focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="base-yield"
              className="mb-1 block text-xs font-semibold uppercase tracking-wide text-cocoa-soft"
            >
              Base Yield
            </label>
            <input
              id="base-yield"
              type="number"
              min={1}
              step={1}
              value={baseYield}
              onChange={(e) => setBaseYield(e.target.value)}
              className="w-full rounded-xl border border-border-warm bg-cream/60 px-3.5 py-2.5 text-sm text-cocoa focus:border-terracotta focus:bg-surface focus:outline-none"
            />
          </div>
        </div>

        {/* Time & Heat */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="cook-time"
              className="mb-1 flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-cocoa-soft"
            >
              <Clock className="h-3.5 w-3.5 text-amber-700" />
              Cooking Time
            </label>
            <input
              id="cook-time"
              type="text"
              value={cookTime}
              onChange={(e) => setCookTime(e.target.value)}
              placeholder="e.g., 35-40 mins"
              className="w-full rounded-xl border border-border-warm bg-cream/60 px-3.5 py-2.5 text-sm text-cocoa placeholder:text-cocoa-muted focus:border-terracotta focus:bg-surface focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="heat-setting"
              className="mb-1 flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-cocoa-soft"
            >
              <Flame className="h-3.5 w-3.5 text-terracotta" />
              Fire / Heat Setting
            </label>
            <input
              id="heat-setting"
              type="text"
              value={heatSetting}
              onChange={(e) => setHeatSetting(e.target.value)}
              placeholder="e.g., 180°C (350°F)"
              className="w-full rounded-xl border border-border-warm bg-cream/60 px-3.5 py-2.5 text-sm text-cocoa placeholder:text-cocoa-muted focus:border-terracotta focus:bg-surface focus:outline-none"
            />
          </div>
        </div>

        {/* Dynamic Ingredient Builder */}
        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-cocoa-soft">
              Ingredients (for 1 batch) *
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => addRow("existing")}
                disabled={ingredients.length === 0}
                className="inline-flex items-center gap-1 rounded-full bg-terracotta-soft px-2.5 py-1 text-xs font-semibold text-terracotta transition-colors hover:bg-terracotta hover:text-white disabled:opacity-40"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Row
              </button>
              <button
                type="button"
                onClick={() => addRow("new")}
                className="inline-flex items-center gap-1 rounded-full border border-border-warm bg-surface px-2.5 py-1 text-xs font-semibold text-cocoa transition-colors hover:bg-surface-muted"
              >
                <Sparkles className="h-3 w-3 text-terracotta" />
                New Item
              </button>
            </div>
          </div>

          <div className="space-y-2.5">
            {rows.map((row, idx) => {
              const unitHint =
                row.mode === "existing"
                  ? getSelectedUnit(row.ingredient_id)
                  : row.new_unit;

              return (
                <div
                  key={row.rowId}
                  className="rounded-2xl border border-border-warm bg-cream/70 p-3 space-y-2.5"
                >
                  {/* Row Mode Toggle + Remove */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="inline-flex rounded-lg border border-border-warm bg-surface p-0.5 text-[11px] font-semibold">
                      <button
                        type="button"
                        disabled={ingredients.length === 0}
                        onClick={() =>
                          updateRow(row.rowId, {
                            mode: "existing",
                            ingredient_id:
                              row.ingredient_id || ingredients[0]?.id || "",
                          })
                        }
                        className={`rounded-md px-2.5 py-1 transition-colors disabled:opacity-40 ${
                          row.mode === "existing"
                            ? "bg-cocoa text-cream"
                            : "text-cocoa-soft hover:text-cocoa"
                        }`}
                      >
                        Existing
                      </button>
                      <button
                        type="button"
                        onClick={() => updateRow(row.rowId, { mode: "new" })}
                        className={`rounded-md px-2.5 py-1 transition-colors ${
                          row.mode === "new"
                            ? "bg-terracotta text-white"
                            : "text-cocoa-soft hover:text-cocoa"
                        }`}
                      >
                        + New Inline
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-cocoa-muted">
                        #{idx + 1}
                      </span>
                      <button
                        type="button"
                        aria-label="Remove ingredient row"
                        disabled={rows.length === 1}
                        onClick={() => removeRow(row.rowId)}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-cocoa-muted transition-colors hover:bg-red-50 hover:text-red-700 disabled:opacity-30"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {row.mode === "existing" ? (
                    <div className="grid grid-cols-3 gap-2">
                      <select
                        aria-label="Existing ingredient"
                        value={row.ingredient_id}
                        onChange={(e) =>
                          updateRow(row.rowId, {
                            ingredient_id: e.target.value,
                          })
                        }
                        className="col-span-2 rounded-xl border border-border-warm bg-surface px-3 py-2 text-sm text-cocoa focus:border-terracotta focus:outline-none"
                      >
                        {ingredients.map((ing) => (
                          <option key={ing.id} value={ing.id}>
                            {ing.name} ({ing.unit})
                          </option>
                        ))}
                      </select>

                      <div className="relative">
                        <input
                          type="number"
                          aria-label="Quantity for 1 batch"
                          min={0}
                          step="any"
                          placeholder="Qty"
                          value={row.quantity}
                          onChange={(e) =>
                            updateRow(row.rowId, { quantity: e.target.value })
                          }
                          className="w-full rounded-xl border border-border-warm bg-surface py-2 pl-3 pr-9 text-sm font-medium text-cocoa focus:border-terracotta focus:outline-none"
                        />
                        {unitHint && (
                          <span className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-[11px] font-medium text-cocoa-muted">
                            {unitHint}
                          </span>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-6">
                      <input
                        type="text"
                        placeholder="Ingredient name *"
                        value={row.new_name}
                        onChange={(e) =>
                          updateRow(row.rowId, { new_name: e.target.value })
                        }
                        className="col-span-2 rounded-xl border border-border-warm bg-surface px-3 py-2 text-sm text-cocoa placeholder:text-cocoa-muted focus:border-terracotta focus:outline-none sm:col-span-3"
                      />

                      <input
                        type="number"
                        min={0}
                        step="any"
                        placeholder="Qty *"
                        value={row.quantity}
                        onChange={(e) =>
                          updateRow(row.rowId, { quantity: e.target.value })
                        }
                        className="rounded-xl border border-border-warm bg-surface px-3 py-2 text-sm text-cocoa placeholder:text-cocoa-muted focus:border-terracotta focus:outline-none sm:col-span-1"
                      />

                      <input
                        type="text"
                        list="unit-suggestions"
                        placeholder="Unit *"
                        value={row.new_unit}
                        onChange={(e) =>
                          updateRow(row.rowId, { new_unit: e.target.value })
                        }
                        className="rounded-xl border border-border-warm bg-surface px-3 py-2 text-sm text-cocoa placeholder:text-cocoa-muted focus:border-terracotta focus:outline-none sm:col-span-2"
                      />

                      <select
                        aria-label="Category"
                        value={row.new_category}
                        onChange={(e) =>
                          updateRow(row.rowId, { new_category: e.target.value })
                        }
                        className="col-span-2 rounded-xl border border-border-warm bg-surface px-3 py-2 text-xs font-medium text-cocoa focus:border-terracotta focus:outline-none sm:col-span-6"
                      >
                        {DEFAULT_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <datalist id="unit-suggestions">
            {COMMON_UNITS.map((u) => (
              <option key={u} value={u} />
            ))}
          </datalist>
        </div>

        {/* Instructions */}
        <div>
          <label
            htmlFor="recipe-instructions"
            className="mb-1 block text-xs font-semibold uppercase tracking-wide text-cocoa-soft"
          >
            Instructions (Optional)
          </label>
          <textarea
            id="recipe-instructions"
            rows={3}
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            placeholder="Step-by-step mixing, pan size, baking notes..."
            className="w-full rounded-xl border border-border-warm bg-cream/60 px-3.5 py-2 text-sm text-cocoa placeholder:text-cocoa-muted focus:border-terracotta focus:bg-surface focus:outline-none"
          />
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-border-warm pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-border-warm px-4 py-2.5 text-sm font-medium text-cocoa-soft transition-colors hover:bg-surface-muted"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-terracotta px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-all hover:bg-terracotta-dark active:scale-[0.98] disabled:opacity-60"
          >
            {submitting
              ? "Saving..."
              : editingRecipe
              ? "Update Recipe"
              : "Save Recipe"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
