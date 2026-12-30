"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Minus, Plus, Trash2, ShoppingBag } from "lucide-react";
import { Modal } from "@/components/Modal";
import { getRelativeISO } from "@/lib/constants";
import type {
  CreateOrderInput,
  OrderWithItems,
  RecipeWithIngredients,
} from "@/types/database";

interface OrderRow {
  rowId: string;
  recipe_id: string;
  quantity: number;
}

interface AddOrderModalProps {
  open: boolean;
  onClose: () => void;
  recipes: RecipeWithIngredients[];
  onSubmit: (input: CreateOrderInput) => Promise<void>;
  initialOrder?: OrderWithItems | null;
}

function makeRow(recipeId: string, quantity = 1): OrderRow {
  return {
    rowId: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    recipe_id: recipeId,
    quantity,
  };
}

export function AddOrderModal({
  open,
  onClose,
  recipes,
  onSubmit,
  initialOrder,
}: AddOrderModalProps) {
  const [customerName, setCustomerName] = useState("");
  const [dueDate, setDueDate] = useState(getRelativeISO(1));
  const [notes, setNotes] = useState("");
  const [rows, setRows] = useState<OrderRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isEditing = Boolean(initialOrder);

  useEffect(() => {
    if (!open) return;
    setError(null);

    if (initialOrder) {
      setCustomerName(initialOrder.customer_name);
      setDueDate(initialOrder.due_date);
      setNotes(initialOrder.notes ?? "");
      setRows(
        initialOrder.order_items.length > 0
          ? initialOrder.order_items.map((item) =>
              makeRow(item.recipe_id, item.quantity)
            )
          : recipes.length > 0
          ? [makeRow(recipes[0].id)]
          : []
      );
    } else {
      setCustomerName("");
      setDueDate(getRelativeISO(1));
      setNotes("");
      setRows(recipes.length > 0 ? [makeRow(recipes[0].id)] : []);
    }
  }, [open, recipes, initialOrder]);

  const addRow = () => {
    const unused = recipes.find(
      (r) => !rows.some((row) => row.recipe_id === r.id)
    );
    const defaultId = unused?.id ?? recipes[0]?.id ?? "";
    setRows((prev) => [...prev, makeRow(defaultId)]);
  };

  const updateRow = (rowId: string, patch: Partial<OrderRow>) => {
    setRows((prev) =>
      prev.map((row) => (row.rowId === rowId ? { ...row, ...patch } : row))
    );
  };

  const removeRow = (rowId: string) => {
    setRows((prev) => prev.filter((row) => row.rowId !== rowId));
  };

  const totalBatches = rows.reduce(
    (sum, r) => sum + (Number.isFinite(r.quantity) ? r.quantity : 0),
    0
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!customerName.trim()) {
      setError("Please enter the customer's name.");
      return;
    }
    if (!dueDate) {
      setError("Please select a due date.");
      return;
    }
    if (rows.length === 0) {
      setError("Add at least one recipe to the order.");
      return;
    }
    if (rows.some((r) => !r.recipe_id || r.quantity <= 0)) {
      setError("Every line item needs a recipe and quantity greater than 0.");
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        customer_name: customerName.trim(),
        due_date: dueDate,
        notes: notes.trim() || undefined,
        items: rows.map((r) => ({
          recipe_id: r.recipe_id,
          quantity: Number(r.quantity),
        })),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save order.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? "Edit Bake Order" : "New Bake Order"}
      description={
        isEditing
          ? "Update the customer, due date, notes, or baked items."
          : "Stack multiple recipes with batch multipliers. Ingredients automatically update the shopping list."
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label
              htmlFor="customer-name"
              className="mb-1 block text-xs font-semibold uppercase tracking-wide text-cocoa-soft"
            >
              Customer Name *
            </label>
            <input
              id="customer-name"
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="e.g., Ana Reyes"
              autoFocus
              className="w-full rounded-xl border border-border-warm bg-cream/60 px-3.5 py-2.5 text-sm text-cocoa placeholder:text-cocoa-muted focus:border-terracotta focus:bg-surface focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="due-date"
              className="mb-1 block text-xs font-semibold uppercase tracking-wide text-cocoa-soft"
            >
              Due Date *
            </label>
            <input
              id="due-date"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full rounded-xl border border-border-warm bg-cream/60 px-3.5 py-2.5 text-sm text-cocoa focus:border-terracotta focus:bg-surface focus:outline-none"
            />
          </div>
        </div>

        {/* Dynamic Recipe Rows */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-cocoa-soft">
              Baked Items *
            </span>
            <button
              type="button"
              onClick={addRow}
              disabled={recipes.length === 0}
              className="inline-flex items-center gap-1 rounded-full bg-terracotta-soft px-2.5 py-1 text-xs font-semibold text-terracotta transition-colors hover:bg-terracotta hover:text-white disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Recipe
            </button>
          </div>

          {recipes.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border-warm bg-cream/60 p-4 text-center text-xs text-cocoa-soft">
              No saved recipes yet. Add a recipe in the Recipes tab first.
            </div>
          ) : (
            <div className="space-y-2.5">
              {rows.map((row) => (
                <div
                  key={row.rowId}
                  className="flex items-center gap-2 rounded-2xl border border-border-warm bg-cream/70 p-2.5"
                >
                  <select
                    aria-label="Select recipe"
                    value={row.recipe_id}
                    onChange={(e) =>
                      updateRow(row.rowId, { recipe_id: e.target.value })
                    }
                    className="min-w-0 flex-1 rounded-xl border border-border-warm bg-surface px-3 py-2 text-sm font-medium text-cocoa focus:border-terracotta focus:outline-none"
                  >
                    {recipes.map((recipe) => (
                      <option key={recipe.id} value={recipe.id}>
                        {recipe.name}
                      </option>
                    ))}
                  </select>

                  <div className="flex shrink-0 items-center rounded-xl border border-border-warm bg-surface">
                    <button
                      type="button"
                      aria-label="Decrease quantity"
                      onClick={() =>
                        updateRow(row.rowId, {
                          quantity: Math.max(1, row.quantity - 1),
                        })
                      }
                      className="flex h-9 w-8 items-center justify-center text-cocoa-soft hover:text-cocoa"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <input
                      type="number"
                      aria-label="Quantity multiplier"
                      min={0.5}
                      step="any"
                      value={row.quantity}
                      onChange={(e) =>
                        updateRow(row.rowId, {
                          quantity: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="w-11 border-x border-border-warm/60 bg-transparent py-1.5 text-center text-sm font-semibold text-cocoa focus:outline-none"
                    />
                    <button
                      type="button"
                      aria-label="Increase quantity"
                      onClick={() =>
                        updateRow(row.rowId, { quantity: row.quantity + 1 })
                      }
                      className="flex h-9 w-8 items-center justify-center text-cocoa-soft hover:text-cocoa"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    aria-label="Remove recipe row"
                    disabled={rows.length === 1}
                    onClick={() => removeRow(row.rowId)}
                    className="flex h-9 w-8 shrink-0 items-center justify-center rounded-xl text-cocoa-muted transition-colors hover:bg-red-50 hover:text-red-700 disabled:opacity-30"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Notes */}
        <div>
          <label
            htmlFor="order-notes"
            className="mb-1 block text-xs font-semibold uppercase tracking-wide text-cocoa-soft"
          >
            Notes (Optional)
          </label>
          <textarea
            id="order-notes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Delivery time, less sugar, birthday dedication..."
            className="w-full resize-none rounded-xl border border-border-warm bg-cream/60 px-3.5 py-2 text-sm text-cocoa placeholder:text-cocoa-muted focus:border-terracotta focus:bg-surface focus:outline-none"
          />
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-border-warm pt-4">
          <div className="flex items-center gap-1.5 text-xs text-cocoa-soft">
            <ShoppingBag className="h-4 w-4 text-terracotta" />
            <span>
              <strong className="text-cocoa">{totalBatches}</strong> total{" "}
              {totalBatches === 1 ? "batch" : "batches"}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-border-warm px-4 py-2.5 text-sm font-medium text-cocoa-soft transition-colors hover:bg-surface-muted"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || recipes.length === 0}
              className="rounded-xl bg-terracotta px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-all hover:bg-terracotta-dark active:scale-[0.98] disabled:opacity-60"
            >
              {submitting
                ? "Saving..."
                : isEditing
                ? "Save Changes"
                : "Save Order"}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}