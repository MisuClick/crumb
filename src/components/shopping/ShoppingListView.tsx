"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Check,
  Copy,
  Loader2,
  Package,
  RotateCcw,
  ShoppingBasket,
  Wheat,
  Milk,
  Tag,
  CheckCircle2,
} from "lucide-react";
import { AppHeader } from "@/components/AppHeader";
import { Toast, type ToastMessage } from "@/components/Toast";
import { getShoppingList } from "@/lib/data";
import { formatWithUnit, sortCategories } from "@/lib/constants";
import type { ShoppingListItem } from "@/types/database";

const CHECKED_STORAGE_KEY = "crumb-shopping-list-checked-v1";

function CategoryIcon({ category }: { category: string }) {
  const lower = category.toLowerCase();
  if (lower.includes("dry")) return <Wheat className="h-4 w-4 text-amber-700" />;
  if (lower.includes("dairy") || lower.includes("egg"))
    return <Milk className="h-4 w-4 text-sky-700" />;
  if (lower.includes("pack")) return <Package className="h-4 w-4 text-stone-700" />;
  return <Tag className="h-4 w-4 text-terracotta" />;
}

export function ShoppingListView() {
  const [items, setItems] = useState<ShoppingListItem[]>([]);
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = useCallback(
    (text: string, tone: "success" | "error" = "success") => {
      setToast({ id: Date.now(), text, tone });
    },
    []
  );

  // Hydrate persisted checkbox state from localStorage
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(CHECKED_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, boolean>;
        if (parsed && typeof parsed === "object") {
          setCheckedIds(parsed);
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const loadList = useCallback(async () => {
    setError(null);
    try {
      const data = await getShoppingList();
      setItems(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load shopping list."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  const toggleItem = (ingredientId: string) => {
    setCheckedIds((prev) => {
      const next = { ...prev, [ingredientId]: !prev[ingredientId] };
      if (!next[ingredientId]) delete next[ingredientId];
      try {
        window.localStorage.setItem(CHECKED_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const clearChecked = () => {
    setCheckedIds({});
    try {
      window.localStorage.removeItem(CHECKED_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
    showToast("Cleared checkmarks");
  };

  const grouped = useMemo(() => {
    const byCat = new Map<string, ShoppingListItem[]>();
    for (const item of items) {
      const arr = byCat.get(item.category) ?? [];
      arr.push(item);
      byCat.set(item.category, arr);
    }
    const orderedCats = sortCategories(Array.from(byCat.keys()));
    return orderedCats.map((category) => ({
      category,
      items: (byCat.get(category) ?? []).sort((a, b) =>
        a.name.localeCompare(b.name)
      ),
    }));
  }, [items]);

  const stats = useMemo(() => {
    const total = items.length;
    const checked = items.filter((i) => checkedIds[i.ingredient_id]).length;
    const needToBuy = items.filter((i) => i.to_buy > 0).length;
    const stocked = total - needToBuy;
    const pct = total > 0 ? Math.round((checked / total) * 100) : 0;
    return { total, checked, needToBuy, stocked, pct };
  }, [items, checkedIds]);

  const handleCopyList = async () => {
    const lines: string[] = ["Crumb Market List (Pending Orders)", ""];
    for (const group of grouped) {
      const toBuyItems = group.items.filter(
        (i) => i.to_buy > 0 && !checkedIds[i.ingredient_id]
      );
      if (toBuyItems.length === 0) continue;
      lines.push(`[${group.category}]`);
      for (const item of toBuyItems) {
        lines.push(`- ${item.name}: ${formatWithUnit(item.to_buy, item.unit)}`);
      }
      lines.push("");
    }
    if (lines.length <= 2) {
      showToast("Everything is checked or in stock!");
      return;
    }
    try {
      await navigator.clipboard.writeText(lines.join("\n").trim());
      showToast("Shopping list copied");
    } catch {
      showToast("Could not copy to clipboard", "error");
    }
  };

  return (
    <>
      <AppHeader
        title="Shopping List"
        subtitle="Auto-tallied from all pending orders"
        action={
          items.length > 0 ? (
            <button
              type="button"
              onClick={() => void handleCopyList()}
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-border-warm bg-surface px-3.5 text-xs font-semibold text-cocoa shadow-2xs transition-colors hover:bg-surface-muted"
            >
              <Copy className="h-3.5 w-3.5 text-terracotta" />
              <span>Copy</span>
            </button>
          ) : null
        }
      />

      <main className="mx-auto max-w-2xl space-y-4 px-4 pt-4">
        {loading ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-border-warm bg-surface py-16 text-cocoa-soft">
            <Loader2 className="h-6 w-6 animate-spin text-terracotta" />
            <p className="mt-2 text-sm">Calculating ingredients...</p>
          </div>
        ) : error ? (
          <div className="rounded-3xl border border-red-200 bg-red-50 p-5 text-center text-sm text-red-900">
            <p className="font-semibold">Couldn&apos;t load shopping list</p>
            <p className="mt-1 text-xs text-red-700">{error}</p>
            <button
              type="button"
              onClick={() => void loadList()}
              className="mt-3 rounded-xl bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800"
            >
              Retry
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-border-warm bg-surface/70 px-6 py-14 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-terracotta-soft text-terracotta">
              <ShoppingBasket className="h-6 w-6" />
            </span>
            <h2 className="mt-3 text-base font-semibold text-cocoa">
              Your market list is empty
            </h2>
            <p className="mt-1 max-w-xs text-xs text-cocoa-soft">
              Add a pending order on the Orders tab and every ingredient will be
              tallied automatically.
            </p>
            <Link
              href="/"
              className="mt-4 inline-flex items-center rounded-full bg-terracotta px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-terracotta-dark"
            >
              Go to Orders
            </Link>
          </div>
        ) : (
          <>
            {/* Progress Card */}
            <section className="rounded-3xl border border-border-warm bg-surface p-4 shadow-[0_2px_10px_-4px_rgba(44,30,22,0.06)]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-terracotta">
                    Market Progress
                  </p>
                  <p className="mt-0.5 text-lg font-bold text-cocoa">
                    {stats.checked} of {stats.total}{" "}
                    <span className="text-sm font-normal text-cocoa-soft">
                      checked
                    </span>
                  </p>
                  <p className="mt-0.5 text-xs text-cocoa-soft">
                    {stats.needToBuy} to buy
                    {stats.stocked > 0 ? ` · ${stats.stocked} already stocked` : ""}
                  </p>
                </div>

                {stats.checked > 0 && (
                  <button
                    type="button"
                    onClick={clearChecked}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border-warm bg-cream px-3 py-1.5 text-xs font-medium text-cocoa-soft transition-colors hover:bg-surface-muted hover:text-cocoa"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reset
                  </button>
                )}
              </div>

              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-surface-muted">
                <div
                  className="h-full rounded-full bg-terracotta transition-all duration-300"
                  style={{ width: `${stats.pct}%` }}
                />
              </div>
            </section>

            {/* Category Groups */}
            <div className="space-y-4">
              {grouped.map(({ category, items: groupItems }) => (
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
                    <span className="rounded-full bg-surface px-2 py-0.5 text-[11px] font-semibold text-cocoa-soft border border-border-warm/80">
                      {groupItems.length}
                    </span>
                  </div>

                  <ul className="divide-y divide-border-warm/60">
                    {groupItems.map((item) => {
                      const isChecked = Boolean(checkedIds[item.ingredient_id]);
                      const isStocked = item.to_buy <= 0;

                      return (
                        <li key={item.ingredient_id}>
                          <button
                            type="button"
                            onClick={() => toggleItem(item.ingredient_id)}
                            className={`flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-cream/60 active:bg-cream ${
                              isChecked ? "bg-surface-muted/35" : ""
                            }`}
                          >
                            {/* Custom Touch Checkbox */}
                            <span
                              aria-hidden="true"
                              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-2 transition-all ${
                                isChecked
                                  ? "border-sage bg-sage text-white"
                                  : "border-cocoa-muted/50 bg-surface"
                              }`}
                            >
                              {isChecked && (
                                <Check className="h-3.5 w-3.5" strokeWidth={3} />
                              )}
                            </span>

                            {/* Name & Subtext */}
                            <div className="min-w-0 flex-1">
                              <p
                                className={`truncate text-sm font-semibold transition-colors ${
                                  isChecked
                                    ? "line-through text-cocoa-muted"
                                    : "text-cocoa"
                                }`}
                              >
                                {item.name}
                              </p>
                              <p className="mt-0.5 text-xs text-cocoa-muted">
                                Need{" "}
                                <span className="font-medium text-cocoa-soft">
                                  {formatWithUnit(item.total_needed, item.unit)}
                                </span>
                                {" · "}
                                Stock{" "}
                                <span className="font-medium text-cocoa-soft">
                                  {formatWithUnit(item.stock_on_hand, item.unit)}
                                </span>
                              </p>
                            </div>

                            {/* Highlighted TO BUY Pill */}
                            <div className="shrink-0 text-right">
                              {isStocked ? (
                                <span
                                  className={`inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-sage-soft px-2.5 py-1 text-xs font-semibold text-sage ${
                                    isChecked ? "opacity-55" : ""
                                  }`}
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  In stock
                                </span>
                              ) : (
                                <div
                                  className={`rounded-2xl border px-3 py-1.5 transition-opacity ${
                                    isChecked
                                      ? "border-border-warm bg-surface-muted text-cocoa-muted opacity-60 line-through"
                                      : "border-terracotta/25 bg-terracotta-soft text-terracotta-dark"
                                  }`}
                                >
                                  <span className="block text-[9px] font-bold uppercase tracking-wider leading-none opacity-80">
                                    Buy
                                  </span>
                                  <span className="block text-sm font-extrabold leading-tight">
                                    {formatWithUnit(item.to_buy, item.unit)}
                                  </span>
                                </div>
                              )}
                            </div>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
            </div>

            <p className="pb-2 text-center text-[11px] text-cocoa-muted">
              Update pantry stock in{" "}
              <Link
                href="/recipes?tab=inventory"
                className="font-semibold text-terracotta underline decoration-terracotta/40 underline-offset-2"
              >
                Recipes → Inventory
              </Link>{" "}
              to lower what you need to buy.
            </p>
          </>
        )}
      </main>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </>
  );
}
