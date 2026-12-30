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
  Pencil,
  Trash2,
  AlertTriangle,
} from "lucide-react";
import { Modal } from "@/components/Modal";
import {
  COMMON_UNITS,
  DEFAULT_CATEGORIES,
  sortCategories,
} from "@/lib/constants";
import type { Ingredient } from "@/types/database";

interface IngredientFormValues {
  name: string;
  unit: string;
  category: string;
  stock_on_hand: number;
}

interface InventoryPanelProps {
  ingredients: Ingredient[];
  usedByRecipeNames: Record<string, string[]>;
  onUpdateStock: (ingredientId: string, stockOnHand: number) => Promise<void>;
  onCreateIngredient: (input: IngredientFormValues) => Promise<void>;
  onUpdateIngredient: (
    ingredientId: string,
    input: IngredientFormValues
  ) => Promise<void>;
  onDeleteIngredient: (ingredientId: string) => Promise<void>;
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
  usedByRecipeNames,
  onUpdateStock,
  onCreateIngredient,
  onUpdateIngredient,
  onDeleteIngredient,
}: InventoryPanelProps) {
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);

  const [editingIngredient, setEditingIngredient] = useState<Ingredient | null>(
    null
  );
  const [editName, setEditName] = useState("");
  const [editUnit, setEditUnit] = useState("g");
  const [editCategory, setEditCategory] = useState<string>(DEFAULT_CATEGORIES[0]);
  const [editStock, setEditStock] = useState("0");
  const [editError, setEditError] = useState<string | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);

  const [pendingDelete, setPendingDelete] = useState<Ingredient | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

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

  const openEditModal = (ingredient: Ingredient) => {
    setEditError(null);
    setEditingIngredient(ingredient);
    setEditName(ingredient.name);
    setEditUnit(ingredient.unit);
    setEditCategory(ingredient.category);
    setEditStock(String(ingredient.stock_on_hand));
  };

  const closeEditModal = () => {
    if (savingEdit) return;
    setEditingIngredient(null);
    setEditError(null);
  };

  const handleEditSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingIngredient) return;
    setEditError(null);

    const trimmedName = editName.trim();
    const trimmedUnit = editUnit.trim();
    if (!trimmedName || !trimmedUnit) {
      setEditError("Ingredient name and unit are required.");
      return;
    }

    const parsedStock = Number(editStock);
    if (!Number.isFinite(parsedStock) || parsedStock < 0) {
      setEditError("Stock on hand must be 0 or greater.");
      return;
    }

    setSavingEdit(true);
    try {
      await onUpdateIngredient(editingIngredient.id, {
        name: trimmedName,
        unit: trimmedUnit,
        category: editCategory,
        stock_on_hand: parsedStock,
      });
      setDrafts((prev) => {
        const copy = { ...prev };
        delete copy[editingIngredient.id];
        return copy;
      });
      setEditingIngredient(null);
    } catch (err) {
      setEditError(
        err instanceof Error ? err.message : "Could not update ingredient."
      );
    } finally {
      setSavingEdit(false);
    }
  };

  const categoryOptions = useMemo(() => {
    const set = new Set<string>(DEFAULT_CATEGORIES);
    if (editingIngredient?.category) set.add(editingIngredient.category);
    return sortCategories(Array.from(set));
  }, [editingIngredient]);

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleteError(null);
    setDeleting(true);
    try {
      await onDeleteIngredient(pendingDelete.id);
      setPendingDelete(null);
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : "Could not delete ingredient."
      );
    } finally {
      setDeleting(false);
    }
  };

  const affectedRecipes = pendingDelete
    ? usedByRecipeNames[pendingDelete.id] ?? []
    : [];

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
                  className="flex flex-col gap-2.5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start justify-between gap-2 sm:min-w-0 sm:flex-1">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-sm font-semibold text-cocoa">
                          {ing.name}
                        </span>
                        {isSaved && (
                          <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-sage-soft px-1.5 py-0.5 text-[10px] font-semibold text-sage">
                            <Check className="h-2.5 w-2.5" />
                            Saved
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-cocoa-muted">
                        Unit: {ing.unit} · Step ±{step}
                      </p>
                    </div>

                    {/* Mobile Edit / Delete actions on top row */}
                    <div className="flex shrink-0 items-center gap-1 sm:hidden">
                      <button
                        type="button"
                        aria-label={`Edit ${ing.name}`}
                        disabled={isSaving || deleting || savingEdit}
                        onClick={() => openEditModal(ing)}
                        className="flex h-8 w-8 items-center justify-center rounded-xl text-cocoa-muted transition-colors hover:bg-terracotta-soft hover:text-terracotta disabled:opacity-35"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${ing.name}`}
                        disabled={isSaving || deleting || savingEdit}
                        onClick={() => {
                          setDeleteError(null);
                          setPendingDelete(ing);
                        }}
                        className="flex h-8 w-8 items-center justify-center rounded-xl text-cocoa-muted transition-colors hover:bg-red-50 hover:text-red-700 disabled:opacity-35"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Inline Stock Stepper & Desktop Actions */}
                  <div className="flex items-center justify-between gap-2 sm:shrink-0 sm:justify-end">
                    <span className="text-[11px] font-medium text-cocoa-muted sm:hidden">
                      Stock on hand
                    </span>
                    <div className="flex items-center gap-1.5">
                      <div className="flex items-center rounded-xl border border-border-warm bg-cream/60">
                        <button
                          type="button"
                          aria-label={`Decrease ${ing.name} stock`}
                          disabled={
                            isSaving ||
                            deleting ||
                            savingEdit ||
                            ing.stock_on_hand <= 0
                          }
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
                          disabled={deleting || savingEdit}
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
                          className="w-16 border-x border-border-warm/60 bg-surface py-1.5 text-center text-sm font-semibold text-cocoa focus:outline-none disabled:opacity-50"
                        />

                        <button
                          type="button"
                          aria-label={`Increase ${ing.name} stock`}
                          disabled={isSaving || deleting || savingEdit}
                          onClick={() =>
                            void commitStock(ing, ing.stock_on_hand + step)
                          }
                          className="flex h-9 w-8 items-center justify-center text-cocoa-soft transition-colors hover:text-cocoa disabled:opacity-35"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="hidden items-center gap-1 sm:flex">
                        <button
                          type="button"
                          aria-label={`Edit ${ing.name}`}
                          disabled={isSaving || deleting || savingEdit}
                          onClick={() => openEditModal(ing)}
                          className="flex h-9 w-8 items-center justify-center rounded-xl text-cocoa-muted transition-colors hover:bg-terracotta-soft hover:text-terracotta disabled:opacity-35"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${ing.name}`}
                          disabled={isSaving || deleting || savingEdit}
                          onClick={() => {
                            setDeleteError(null);
                            setPendingDelete(ing);
                          }}
                          className="flex h-9 w-8 items-center justify-center rounded-xl text-cocoa-muted transition-colors hover:bg-red-50 hover:text-red-700 disabled:opacity-35"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      {/* Edit Ingredient Modal */}
      <Modal
        open={Boolean(editingIngredient)}
        onClose={closeEditModal}
        title="Edit Ingredient"
        description={
          editingIngredient
            ? `Update details for ${editingIngredient.name}. Changes reflect across linked recipes and your shopping list.`
            : undefined
        }
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleEditSubmit} className="space-y-4">
          {editError && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
              {editError}
            </div>
          )}

          <div>
            <label
              htmlFor="edit-ing-name"
              className="mb-1 block text-xs font-semibold uppercase tracking-wide text-cocoa-soft"
            >
              Ingredient Name *
            </label>
            <input
              id="edit-ing-name"
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              placeholder="e.g., All-Purpose Flour"
              className="w-full rounded-xl border border-border-warm bg-cream/60 px-3.5 py-2.5 text-sm text-cocoa placeholder:text-cocoa-muted focus:border-terracotta focus:bg-surface focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="edit-ing-unit"
                className="mb-1 block text-xs font-semibold uppercase tracking-wide text-cocoa-soft"
              >
                Unit *
              </label>
              <input
                id="edit-ing-unit"
                type="text"
                list="edit-inv-unit-suggestions"
                value={editUnit}
                onChange={(e) => setEditUnit(e.target.value)}
                placeholder="g, ml, pcs"
                className="w-full rounded-xl border border-border-warm bg-cream/60 px-3.5 py-2.5 text-sm text-cocoa placeholder:text-cocoa-muted focus:border-terracotta focus:bg-surface focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="edit-ing-stock"
                className="mb-1 block text-xs font-semibold uppercase tracking-wide text-cocoa-soft"
              >
                Stock on Hand
              </label>
              <input
                id="edit-ing-stock"
                type="number"
                min={0}
                step="any"
                value={editStock}
                onChange={(e) => setEditStock(e.target.value)}
                className="w-full rounded-xl border border-border-warm bg-cream/60 px-3.5 py-2.5 text-sm text-cocoa focus:border-terracotta focus:bg-surface focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="edit-ing-category"
              className="mb-1 block text-xs font-semibold uppercase tracking-wide text-cocoa-soft"
            >
              Category
            </label>
            <select
              id="edit-ing-category"
              value={editCategory}
              onChange={(e) => setEditCategory(e.target.value)}
              className="w-full rounded-xl border border-border-warm bg-cream/60 px-3.5 py-2.5 text-sm text-cocoa focus:border-terracotta focus:bg-surface focus:outline-none"
            >
              {categoryOptions.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <datalist id="edit-inv-unit-suggestions">
            {COMMON_UNITS.map((u) => (
              <option key={u} value={u} />
            ))}
          </datalist>

          <div className="flex items-center justify-end gap-2 border-t border-border-warm pt-4">
            <button
              type="button"
              disabled={savingEdit}
              onClick={closeEditModal}
              className="rounded-xl border border-border-warm px-4 py-2.5 text-sm font-medium text-cocoa-soft transition-colors hover:bg-surface-muted disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingEdit}
              className="rounded-xl bg-terracotta px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-all hover:bg-terracotta-dark active:scale-[0.98] disabled:opacity-60"
            >
              {savingEdit ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Ingredient Confirmation Dialog */}
      <Modal
        open={Boolean(pendingDelete)}
        onClose={() => {
          if (!deleting) {
            setPendingDelete(null);
            setDeleteError(null);
          }
        }}
        title="Delete Ingredient"
        description={
          pendingDelete
            ? `${pendingDelete.name} · ${pendingDelete.category}`
            : undefined
        }
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          {deleteError && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
              {deleteError}
            </div>
          )}

          <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/90 p-3.5 text-xs text-amber-950">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <div className="space-y-1.5 leading-relaxed">
              <p>
                Deleting <strong>{pendingDelete?.name}</strong> removes it from
                your inventory and{" "}
                <strong>will unlink it from any recipes using it</strong>. This
                cannot be undone.
              </p>
              {affectedRecipes.length > 0 && (
                <p className="text-amber-900">
                  Currently used in:{" "}
                  <strong>{affectedRecipes.join(", ")}</strong>
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              disabled={deleting}
              onClick={() => {
                setPendingDelete(null);
                setDeleteError(null);
              }}
              className="rounded-xl border border-border-warm px-4 py-2.5 text-sm font-medium text-cocoa-soft transition-colors hover:bg-surface-muted disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={() => void handleConfirmDelete()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-red-700 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-red-800 disabled:opacity-60"
            >
              <Trash2 className="h-4 w-4" />
              {deleting ? "Deleting..." : "Delete Ingredient"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
