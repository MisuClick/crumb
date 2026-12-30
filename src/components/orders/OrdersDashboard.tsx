"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Plus,
  ShoppingBasket,
  ClipboardList,
  Loader2,
  ArrowUpRight,
  CalendarPlus,
  Check,
  X,
} from "lucide-react";
import { AppHeader } from "@/components/AppHeader";
import { Toast, type ToastMessage } from "@/components/Toast";
import { OrderCard } from "@/components/orders/OrderCard";
import { AddOrderModal } from "@/components/orders/AddOrderModal";
import {
  createOrder,
  deleteOrder,
  getOrders,
  getRecipes,
  updateOrderStatus,
} from "@/lib/data";
import { ORDER_STATUS_META } from "@/lib/constants";
import type {
  CreateOrderInput,
  OrderStatus,
  OrderWithItems,
  RecipeWithIngredients,
} from "@/types/database";

type FilterTab = "pending" | "baking" | "completed" | "all";

export function OrdersDashboard() {
  const [orders, setOrders] = useState<OrderWithItems[]>([]);
  const [recipes, setRecipes] = useState<RecipeWithIngredients[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<FilterTab>("pending");
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [calendarFeedUrl, setCalendarFeedUrl] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = useCallback((text: string, tone: "success" | "error" = "success") => {
    setToast({ id: Date.now(), text, tone });
  }, []);

  const handleSyncCalendar = async () => {
    const feedUrl = `${window.location.origin}/api/calendar.ics`;
    setCalendarFeedUrl(feedUrl);
    try {
      await navigator.clipboard.writeText(feedUrl);
      showToast("Calendar feed URL copied");
    } catch {
      showToast("Copy the link below to subscribe", "error");
    }
  };

  const loadData = useCallback(async () => {
    setError(null);
    try {
      const [orderData, recipeData] = await Promise.all([
        getOrders(),
        getRecipes(),
      ]);
      setOrders(orderData);
      setRecipes(recipeData);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load orders.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const counts = useMemo(() => {
    const map = { pending: 0, baking: 0, completed: 0, all: orders.length };
    for (const order of orders) {
      if (order.status === "pending") map.pending += 1;
      if (order.status === "baking") map.baking += 1;
      if (order.status === "completed") map.completed += 1;
    }
    return map;
  }, [orders]);

  const pendingBatches = useMemo(() => {
    return orders
      .filter((o) => o.status === "pending")
      .reduce(
        (sum, o) => sum + o.order_items.reduce((s, i) => s + i.quantity, 0),
        0
      );
  }, [orders]);

  const visibleOrders = useMemo(() => {
    const filtered =
      activeFilter === "all"
        ? orders
        : orders.filter((o) => o.status === activeFilter);

    return [...filtered].sort((a, b) => a.due_date.localeCompare(b.due_date));
  }, [orders, activeFilter]);

  const handleCreateOrder = async (input: CreateOrderInput) => {
    await createOrder(input);
    await loadData();
    setActiveFilter("pending");
    showToast(`Added order for ${input.customer_name}`);
  };

  const handleStatusChange = async (orderId: string, nextStatus: OrderStatus) => {
    setUpdatingId(orderId);
    try {
      await updateOrderStatus(orderId, nextStatus);
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: nextStatus } : o))
      );
      showToast(`Order marked ${ORDER_STATUS_META[nextStatus].label}`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not update status.",
        "error"
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    const target = orders.find((o) => o.id === orderId);
    if (!target) return;
    if (!window.confirm(`Delete order for ${target.customer_name}?`)) return;

    setUpdatingId(orderId);
    try {
      await deleteOrder(orderId);
      setOrders((prev) => prev.filter((o) => o.id !== orderId));
      showToast("Order deleted");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not delete order.",
        "error"
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const filterTabs: { id: FilterTab; label: string; count: number }[] = [
    { id: "pending", label: "Pending", count: counts.pending },
    { id: "baking", label: "Baking", count: counts.baking },
    { id: "completed", label: "Done", count: counts.completed },
    { id: "all", label: "All", count: counts.all },
  ];

  return (
    <>
      <AppHeader
        title="Orders"
        subtitle="Track customer bakes & due dates"
        action={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void handleSyncCalendar()}
              title="Copy subscribable calendar feed URL"
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-border-warm bg-surface px-3 text-xs font-semibold text-cocoa shadow-2xs transition-colors hover:bg-surface-muted"
            >
              <CalendarPlus className="h-4 w-4 text-terracotta" />
              <span className="hidden sm:inline">Sync Calendar</span>
            </button>
            <button
              type="button"
              onClick={() => setAddModalOpen(true)}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-terracotta px-4 text-sm font-semibold text-white shadow-xs transition-all hover:bg-terracotta-dark active:scale-[0.98]"
            >
              <Plus className="h-4 w-4" strokeWidth={2.5} />
              <span>Add</span>
            </button>
          </div>
        }
      />

      <main className="mx-auto max-w-2xl space-y-4 px-4 pt-4">
        {calendarFeedUrl && (
          <section
            role="status"
            className="flex items-start justify-between gap-3 rounded-2xl border border-emerald-200 bg-sage-soft/90 px-4 py-3 text-xs text-cocoa"
          >
            <div className="min-w-0 space-y-1">
              <p className="flex items-center gap-1.5 font-semibold text-sage">
                <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2.5} />
                <span className="truncate">
                  Copied: <code className="font-mono">{calendarFeedUrl}</code>
                </span>
              </p>
              <p className="leading-snug text-cocoa-soft">
                Paste in <strong>Google Calendar → Add calendar → From URL</strong>{" "}
                (live auto-sync works after deploying to Vercel).
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCalendarFeedUrl(null)}
              aria-label="Dismiss calendar tip"
              className="rounded-full p-1 text-cocoa-muted transition-colors hover:bg-surface/70 hover:text-cocoa"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </section>
        )}

        {/* Compact Summary + Shopping Link */}
        <section className="flex items-center justify-between gap-3 rounded-3xl border border-border-warm bg-gradient-to-br from-terracotta-soft/90 via-surface to-surface p-4">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-terracotta">
              Queue Summary
            </p>
            <p className="mt-0.5 text-lg font-bold text-cocoa">
              {counts.pending} pending{" "}
              <span className="text-sm font-normal text-cocoa-soft">
                · {pendingBatches} {pendingBatches === 1 ? "batch" : "batches"}
              </span>
            </p>
            <p className="mt-0.5 text-xs text-cocoa-soft">
              {counts.baking > 0
                ? `${counts.baking} currently in the oven`
                : "Ready to prep your market list"}
            </p>
          </div>
          <Link
            href="/shopping-list"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-2xl border border-terracotta/25 bg-surface px-3.5 py-2.5 text-xs font-semibold text-terracotta shadow-2xs transition-colors hover:bg-terracotta hover:text-white"
          >
            <ShoppingBasket className="h-4 w-4" />
            <span>Market List</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </section>

        {/* Filter Pills */}
        <div
          role="tablist"
          aria-label="Filter orders by status"
          className="flex gap-1.5 overflow-x-auto pb-1"
        >
          {filterTabs.map((tab) => {
            const active = activeFilter === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setActiveFilter(tab.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all ${
                  active
                    ? "border-cocoa bg-cocoa text-cream shadow-2xs"
                    : "border-border-warm bg-surface text-cocoa-soft hover:border-cocoa/30 hover:text-cocoa"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] leading-none ${
                    active
                      ? "bg-cream/20 text-cream"
                      : "bg-surface-muted text-cocoa-soft"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Content */}
        {loading ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-border-warm bg-surface py-16 text-cocoa-soft">
            <Loader2 className="h-6 w-6 animate-spin text-terracotta" />
            <p className="mt-2 text-sm">Loading orders...</p>
          </div>
        ) : error ? (
          <div className="rounded-3xl border border-red-200 bg-red-50 p-5 text-center text-sm text-red-900">
            <p className="font-semibold">Couldn&apos;t load orders</p>
            <p className="mt-1 text-xs text-red-700">{error}</p>
            <button
              type="button"
              onClick={() => void loadData()}
              className="mt-3 rounded-xl bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800"
            >
              Retry
            </button>
          </div>
        ) : visibleOrders.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-border-warm bg-surface/70 px-6 py-14 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-terracotta-soft text-terracotta">
              <ClipboardList className="h-6 w-6" />
            </span>
            <h2 className="mt-3 text-base font-semibold text-cocoa">
              No {activeFilter === "all" ? "" : activeFilter} orders
            </h2>
            <p className="mt-1 max-w-xs text-xs text-cocoa-soft">
              {activeFilter === "pending"
                ? "Add a new bake order to automatically tally every ingredient for your next grocery run."
                : "Orders moved into this stage will appear here sorted by due date."}
            </p>
            {activeFilter === "pending" && (
              <button
                type="button"
                onClick={() => setAddModalOpen(true)}
                className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-terracotta px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-terracotta-dark"
              >
                <Plus className="h-3.5 w-3.5" />
                Add First Order
              </button>
            )}
          </div>
        ) : (
          <section className="space-y-3">
            {visibleOrders.map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                updatingId={updatingId}
                onStatusChange={handleStatusChange}
                onDelete={handleDeleteOrder}
              />
            ))}
          </section>
        )}
      </main>

      <AddOrderModal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        recipes={recipes}
        onSubmit={handleCreateOrder}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </>
  );
}
