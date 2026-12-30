"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Clock, Flame, Package, Plus, Trash2 } from "lucide-react";
import { Modal } from "@/components/Modal";
import type {
  Ingredient,
  RecipeWithIngredients,
  SaveRecipeInput,
} from "@/types/database";

interface BuilderRow {
  rowId: string;
  measure: string;
  name: string;
}

interface RecipeFormModalProps {
  open: boolean;
  onClose: () => void;
  editingRecipe: RecipeWithIngredients | null;
  ingredients: Ingredient[];
  onSubmit: (input: SaveRecipeInput) => Promise<void>;
}

const MEASURE_UNITS = [
  "cups?",
  "tbsp\\.?",
  "tablespoons?",
  "tsp\\.?",
  "teaspoons?",
  "kg",
  "g",
  "grams?",
  "mg",
  "ml",
  "l",
  "liters?",
  "oz",
  "ounces?",
  "lbs?",
  "pounds?",
  "pcs?",
  "pieces?",
  "cans?",
  "packs?",
  "boxes?",
  "box",
  "bottles?",
  "bags?",
  "sticks?",
  "bars?",
  "pinch(?:es)?",
  "dash(?:es)?",
  "drops?",
  "cloves?",
  "slices?",
  "large",
  "medium",
  "med\\.?",
  "small",
  "whole",
  "big",
  "x",
].join("|");

// Treat leading dimensions like "7 inch Cake Box" or "10 cm ribbon" as part of the item name
const DIMENSION_PREFIX_RE = /^\d+(?:\.\d+)?\s*(?:inch(?:es)?|in\.?|cm|mm|")\b/i;

const MEASURE_PREFIX_RE = new RegExp(
  `^(\\d+(?:\\s+\\d+\\/\\d+|\\/\\d+|\\.\\d+)?(?:\\s*(?:${MEASURE_UNITS}))?)\\s+(.+)$`,
  "i"
);

function parseItemLine(line: string): { measure: string; name: string } {
  const trimmed = line.trim();
  if (!trimmed) return { measure: "", name: "" };
  if (DIMENSION_PREFIX_RE.test(trimmed)) {
    return { measure: "", name: trimmed };
  }

  const match = trimmed.match(MEASURE_PREFIX_RE);
  if (match) {
    return {
      measure: match[1].trim(),
      name: match[2].trim(),
    };
  }
  return { measure: "", name: trimmed };
}

function makeRow(measure = "", name = ""): BuilderRow {
  return {
    rowId: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    measure,
    name,
  };
}

function parseLinesToRows(text: string | null | undefined): BuilderRow[] {
  const lines = (text ?? "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  return lines.map((line) => {
    const parsed = parseItemLine(line);
    return makeRow(parsed.measure, parsed.name);
  });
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
  const [rows, setRows] = useState<BuilderRow[]>([]);
  const [packagingRows, setPackagingRows] = useState<BuilderRow[]>([]);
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

      const ingRows = parseLinesToRows(editingRecipe.ingredients_text);
      if (ingRows.length > 0) {
        setRows(ingRows);
      } else {
        const linkedNonPackaging = editingRecipe.recipe_ingredients
          .filter((ri) => ri.ingredient.category.toLowerCase() !== "packaging")
          .map((ri) => makeRow("", ri.ingredient.name));
        setRows(linkedNonPackaging.length > 0 ? linkedNonPackaging : [makeRow()]);
      }

      const pkgRows = parseLinesToRows(editingRecipe.packaging_text);
      if (pkgRows.length > 0) {
        setPackagingRows(pkgRows);
      } else {
        const linkedPackaging = editingRecipe.recipe_ingredients
          .filter((ri) => ri.ingredient.category.toLowerCase() === "packaging")
          .map((ri) => makeRow("", ri.ingredient.name));
        setPackagingRows(linkedPackaging);
      }
    } else {
      setName("");
      setBaseYield("1");
      setCookTime("");
      setHeatSetting("");
      setInstructions("");
      setRows([makeRow()]);
      setPackagingRows([]);
    }
  }, [open, editingRecipe]);

  const updateRow = (
    setter: React.Dispatch<React.SetStateAction<BuilderRow[]>>,
    rowId: string,
    patch: Partial<Omit<BuilderRow, "rowId">>
  ) => {
    setter((prev) =>
      prev.map((row) => (row.rowId === rowId ? { ...row, ...patch } : row))
    );
  };

  const removeIngredientRow = (rowId: string) => {
    setRows((prev) => {
      if (prev.length <= 1) return [makeRow()];
      return prev.filter((row) => row.rowId !== rowId);
    });
  };

  const removePackagingRow = (rowId: string) => {
    setPackagingRows((prev) => prev.filter((row) => row.rowId !== rowId));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError("Recipe name is required.");
      return;
    }

    const nonEmptyIngredients = rows
      .map((r) => ({ measure: r.measure.trim(), name: r.name.trim() }))
      .filter((r) => r.measure.length > 0 || r.name.length > 0);

    for (const row of nonEmptyIngredients) {
      if (!row.name) {
        setError(
          `Add an ingredient name next to "${row.measure}" or remove that row.`
        );
        return;
      }
    }

    const nonEmptyPackaging = packagingRows
      .map((r) => ({ measure: r.measure.trim(), name: r.name.trim() }))
      .filter((r) => r.measure.length > 0 || r.name.length > 0);

    for (const row of nonEmptyPackaging) {
      if (!row.name) {
        setError(
          `Add a packaging item name next to "${row.measure}" or remove that row.`
        );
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
        rows: nonEmptyIngredients,
        packaging_rows: nonEmptyPackaging,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save recipe.");
    } finally {
      setSubmitting(false);
    }
  };

  const existingIngredientNames = ingredients
    .filter((i) => i.category.toLowerCase() !== "packaging")
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((i) => i.name);

  const existingPackagingNames = ingredients
    .filter((i) => i.category.toLowerCase() === "packaging")
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((i) => i.name);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingRecipe ? "Edit Recipe" : "Add New Recipe"}
      description="Enter baking ingredients and packaging separately—each section auto-syncs to your shopping list."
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

        {/* Recipe Measurements Row Builder */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-cocoa-soft">
              Recipe Measurements
            </span>
            <span className="text-[11px] text-cocoa-muted">
              Auto-tagged to Shopping List
            </span>
          </div>

          <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)_2.25rem] gap-2 px-1 text-[10px] font-bold uppercase tracking-wider text-cocoa-muted">
            <span>Qty / Measure</span>
            <span>Ingredient Name</span>
            <span className="sr-only">Remove</span>
          </div>

          <div className="space-y-2">
            {rows.map((row, idx) => (
              <div
                key={row.rowId}
                className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)_2.25rem] items-center gap-2"
              >
                <input
                  type="text"
                  aria-label={`Quantity or measure for ingredient ${idx + 1}`}
                  value={row.measure}
                  onChange={(e) =>
                    updateRow(setRows, row.rowId, { measure: e.target.value })
                  }
                  placeholder="1/4 cup, 300g"
                  className="w-full rounded-xl border border-border-warm bg-cream/60 px-3 py-2.5 text-sm text-cocoa placeholder:text-cocoa-muted focus:border-terracotta focus:bg-surface focus:outline-none"
                />

                <input
                  type="text"
                  list="recipe-ingredient-suggestions"
                  aria-label={`Ingredient name ${idx + 1}`}
                  value={row.name}
                  onChange={(e) =>
                    updateRow(setRows, row.rowId, { name: e.target.value })
                  }
                  placeholder="Cocoa Powder"
                  className="w-full rounded-xl border border-border-warm bg-cream/60 px-3 py-2.5 text-sm text-cocoa placeholder:text-cocoa-muted focus:border-terracotta focus:bg-surface focus:outline-none"
                />

                <button
                  type="button"
                  aria-label={`Remove ingredient row ${idx + 1}`}
                  onClick={() => removeIngredientRow(row.rowId)}
                  className="flex h-9 w-9 items-center justify-center rounded-xl text-cocoa-muted transition-colors hover:bg-red-50 hover:text-red-700"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          <datalist id="recipe-ingredient-suggestions">
            {existingIngredientNames.map((ingName) => (
              <option key={ingName} value={ingName} />
            ))}
          </datalist>

          <button
            type="button"
            onClick={() => setRows((prev) => [...prev, makeRow()])}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-terracotta/40 bg-terracotta-soft/50 px-3 py-2.5 text-xs font-semibold text-terracotta transition-colors hover:bg-terracotta-soft"
          >
            <Plus className="h-4 w-4" />
            Add Ingredient
          </button>
        </div>

        {/* Packaging Row Builder */}
        <div className="space-y-2.5 rounded-2xl border border-border-warm/80 bg-surface-muted/35 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-cocoa-soft">
              <Package className="h-3.5 w-3.5 text-stone-600" />
              Packaging
            </span>
            <span className="text-[11px] text-cocoa-muted">
              Auto-categorized as Packaging
            </span>
          </div>

          {packagingRows.length > 0 && (
            <>
              <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)_2.25rem] gap-2 px-1 text-[10px] font-bold uppercase tracking-wider text-cocoa-muted">
                <span>Qty</span>
                <span>Packaging Item</span>
                <span className="sr-only">Remove</span>
              </div>

              <div className="space-y-2">
                {packagingRows.map((row, idx) => (
                  <div
                    key={row.rowId}
                    className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)_2.25rem] items-center gap-2"
                  >
                    <input
                      type="text"
                      aria-label={`Quantity for packaging item ${idx + 1}`}
                      value={row.measure}
                      onChange={(e) =>
                        updateRow(setPackagingRows, row.rowId, {
                          measure: e.target.value,
                        })
                      }
                      placeholder="1 pc"
                      className="w-full rounded-xl border border-border-warm bg-surface px-3 py-2.5 text-sm text-cocoa placeholder:text-cocoa-muted focus:border-terracotta focus:outline-none"
                    />

                    <input
                      type="text"
                      list="recipe-packaging-suggestions"
                      aria-label={`Packaging item name ${idx + 1}`}
                      value={row.name}
                      onChange={(e) =>
                        updateRow(setPackagingRows, row.rowId, {
                          name: e.target.value,
                        })
                      }
                      placeholder="7 inch Cake Box"
                      className="w-full rounded-xl border border-border-warm bg-surface px-3 py-2.5 text-sm text-cocoa placeholder:text-cocoa-muted focus:border-terracotta focus:outline-none"
                    />

                    <button
                      type="button"
                      aria-label={`Remove packaging row ${idx + 1}`}
                      onClick={() => removePackagingRow(row.rowId)}
                      className="flex h-9 w-9 items-center justify-center rounded-xl text-cocoa-muted transition-colors hover:bg-red-50 hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}

          <datalist id="recipe-packaging-suggestions">
            {existingPackagingNames.map((pkgName) => (
              <option key={pkgName} value={pkgName} />
            ))}
          </datalist>

          <button
            type="button"
            onClick={() => setPackagingRows((prev) => [...prev, makeRow()])}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-stone-300 bg-surface px-3 py-2 text-xs font-semibold text-cocoa-soft transition-colors hover:border-stone-400 hover:text-cocoa"
          >
            <Plus className="h-4 w-4" />
            Add Packaging
          </button>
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
