"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  Minus,
  Plus,
  Check,
  Wheat,
  Milk,
  Package,
  Tag,
} from "lucide-react";
import {
  COMMON_UNITS,
  DEFAULT_CATEGORIES,
  sortCategories,
} from "@/lib/constants";
import type { Ingredient } from "@/types/database";

interface InventoryPanelProps {
  ingredients: Ingredient[];
  onUpdateStock: (ingredientId: string, stockOnHand: number) => Promise<void>;
  onCreateIngredient: (input: {
    name: string;
    unit: string;
    category: string;
    stock_on_hand: number;
  }) => Promise<void>;
}

function CategoryIcon({ category }: { category: string }) {
  const lower = category.toLowerCase();
  if (lower.includes("dry")) return <Wheat className="h-4 w-4 text-amber-700" />;
  if (lower.includes("dairy") || lower.includes("egg"))
    return <Milk className="h-4 w-4 text-sky-700" />;
  if (lower.includes("pack")) return <Package className="h-4 w-4 text-stone-700" />;
  return <Tag className="h-4 w-4 text-terracotta" />;
}

function getStepForUnit(unit: string): number {
  const lower = unit.toLowerCase();
  if (lower === "g" || lower === "ml") return 50;
  return 1;
}

export function InventoryPanel({
  ingredients,
  onUpdateStock,
  onCreateIngredient,
}: InventoryPanelProps) {
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);

  const [showNewForm, setShowNewForm] = useState(false);
  const [newName, setNewName] = useState("");
  const [newUnit, setNewUnit] = useState("g");
  const [newCategory, setNewCategory] = useState<string>(DEFAULT_CATEGORIES[0]);
  const [newStock, setNewStock] = useState("0");
  const [newError, setNewError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  const grouped = useMemo(() => {
    const map = new Map<string, Ingredient[]>();
    for (const ing of ingredients) {
      const list = map.get(ing.category) ?? [];
      list.push(ing);
      map.set(ing.category, list);
    }
    return sortCategories(Array.from(map.keys())).map((category) => ({
      category,
      items: (map.get(category) ?? []).sort((a, b) =>
        a.name.localeCompare(b.name)
      ),
    }));
  }, [ingredients]);

  const commitStock = async (ingredient: Ingredient, nextVal: number) => {
    const clean = Math.max(0, Number(nextVal) || 0);
    setSavingId(ingredient.id);
    try {
      await onUpdateStock(ingredient.id, clean);
      setDrafts((prev) => {
        const copy = { ...prev };
        delete copy[ingredient.id];
        return copy;
      });
      setSavedId(ingredient.id);
      window.setTimeout(() => {
        setSavedId((cur) => (cur === ingredient.id ? null : cur));
      }, 1500);
    } finally {
      setSavingId(null);
    }
  };

  const handleAddSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setNewError(null);
    if (!newName.trim() || !newUnit.trim()) {
      setNewError("Enter both ingredient name and unit.");
      return;
    }
    setAdding(true);
    try {
      await onCreateIngredient({
        name: newName.trim(),
        unit: newUnit.trim(),
        category: newCategory,
        stock_on_hand: Math.max(0, Number(newStock) || 0),
      });
      setNewName("");
      setNewUnit("g");
      setNewStock("0");
      setShowNewForm(false);
    } catch (err) {
      setNewError(
        err instanceof Error ? err.message : "Could not add ingredient."
      );
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Add Ingredient Bar */}
      {!showNewForm ? (
        <div className="flex items-center justify-between rounded-2xl border border-border-warm bg-surface px-4 py-3">
          <div>
            <p className="text-sm font-semibold text-cocoa">Pantry Stock</p>
            <p className="text-xs text-cocoa-soft">
              Changes subtract directly from your Shopping List.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowNewForm(true)}
            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-terracotta-soft px-3 py-1.5 text-xs font-semibold text-terracotta transition-colors hover:bg-terracotta hover:text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            New
          </button>
        </div>
      ) : (
        <form
          onSubmit={handleAddSubmit}
          className="space-y-3 rounded-3xl border border-terracotta/30 bg-surface p-4 shadow-xs"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-terracotta">
              Add Pantry Ingredient
            </h3>
            <button
              type="button"
              onClick={() => setShowNewForm(false)}
              className="text-xs font-medium text-cocoa-muted hover:text-cocoa"
            >
              Cancel
            </button>
          </div>

          {newError && (
            <p className="rounded-lg bg-red-50 px-3 py-1.5 text-xs text-red-700">
              {newError}
            </p>
          )}

          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              placeholder="Name (e.g., Vanilla Extract)"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="col-span-2 rounded-xl border border-border-warm bg-cream/60 px-3 py-2 text-sm text-cocoa focus:border-terracotta focus:bg-surface focus:outline-none"
            />
            <input
              type="text"
              list="inv-unit-suggestions"
              placeholder="Unit (g, ml, pcs)"
              value={newUnit}
              onChange={(e) => setNewUnit(e.target.value)}
              className="rounded-xl border border-border-warm bg-cream/60 px-3 py-2 text-sm text-cocoa focus:border-terracotta focus:bg-surface focus:outline-none"
            />
            <input
              type="number"
              min={0}
              step="any"
              placeholder="On hand"
              value={newStock}
              onChange={(e) => setNewStock(e.target.value)}
              className="rounded-xl border border-border-warm bg-cream/60 px-3 py-2 text-sm text-cocoa focus:border-terracotta focus:bg-surface focus:outline-none"
            />
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              className="col-span-2 rounded-xl border border-border-warm bg-cream/60 px-3 py-2 text-sm text-cocoa focus:border-terracotta focus:bg-surface focus:outline-none"
            >
              {DEFAULT_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <datalist id="inv-unit-suggestions">
            {COMMON_UNITS.map((u) => (
              <option key={u} value={u} />
            ))}
          </datalist>

          <button
            type="submit"
            disabled={adding}
            className="w-full rounded-xl bg-terracotta py-2.5 text-sm font-semibold text-white hover:bg-terracotta-dark disabled:opacity-60"
          >
            {adding ? "Adding..." : "Save Ingredient"}
          </button>
        </form>
      )}

      {/* Grouped Ingredients */}
      {grouped.map(({ category, items }) => (
        <section
          key={category}
          className="overflow-hidden rounded-3xl border border-border-warm bg-surface shadow-[0_2px_10px_-4px_rgba(44,30,22,0.06)]"
        >
          <div className="flex items-center justify-between border-b border-border-warm/80 bg-cream/65 px-4 py-2.5">
            <div className="flex items-center gap-2">
              <CategoryIcon category={category} />
              <h2 className="text-xs font-bold uppercase tracking-wider text-cocoa">
                {category}
              </h2>
            </div>
            <span className="rounded-full border border-border-warm/80 bg-surface px-2 py-0.5 text-[11px] font-semibold text-cocoa-soft">
              {items.length}
            </span>
          </div>

          <ul className="divide-y divide-border-warm/60">
            {items.map((ing) => {
              const step = getStepForUnit(ing.unit);
              const draft = drafts[ing.id];
              const displayedVal =
                draft !== undefined ? draft : String(ing.stock_on_hand);
              const isDirty =
                draft !== undefined && Number(draft) !== ing.stock_on_hand;
              const isSaving = savingId === ing.id;
              const isSaved = savedId === ing.id;

              return (
                <li
                  key={ing.id}
                  className="flex items-center justify-between gap-3 px-4 py-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-sm font-semibold text-cocoa">
                        {ing.name}
                      </span>
                      {isSaved && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-sage-soft px-1.5 py-0.5 text-[10px] font-semibold text-sage">
                          <Check className="h-2.5 w-2.5" />
                          Saved
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-cocoa-muted">
                      Unit: {ing.unit} · Step ±{step}
                    </p>
                  </div>

                  {/* Inline Stock Stepper & Input */}
                  <div className="flex shrink-0 items-center gap-1.5">
                    <div className="flex items-center rounded-xl border border-border-warm bg-cream/60">
                      <button
                        type="button"
                        aria-label={`Decrease ${ing.name} stock`}
                        disabled={isSaving || ing.stock_on_hand <= 0}
                        onClick={() =>
                          void commitStock(
                            ing,
                            Math.max(0, ing.stock_on_hand - step)
                          )
                        }
                        className="flex h-9 w-8 items-center justify-center text-cocoa-soft transition-colors hover:text-cocoa disabled:opacity-35"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>

                      <input
                        type="number"
                        aria-label={`${ing.name} stock on hand`}
                        min={0}
                        step="any"
                        value={displayedVal}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [ing.id]: e.target.value,
                          }))
                        }
                        onBlur={() => {
                          if (isDirty) {
                            void commitStock(ing, Number(draft));
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.currentTarget.blur();
                          }
                        }}
                        className="w-16 border-x border-border-warm/60 bg-surface py-1.5 text-center text-sm font-semibold text-cocoa focus:outline-none"
                      />

                      <button
                        type="button"
                        aria-label={`Increase ${ing.name} stock`}
                        disabled={isSaving}
                        onClick={() =>
                          void commitStock(ing, ing.stock_on_hand + step)
                        }
                        className="flex h-9 w-8 items-center justify-center text-cocoa-soft transition-colors hover:text-cocoa disabled:opacity-35"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
