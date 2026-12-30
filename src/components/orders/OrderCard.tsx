"use client";

import {
  Calendar,
  ArrowRight,
  CheckCircle2,
  Flame,
  Pencil,
  StickyNote,
  Trash2,
  RotateCcw,
} from "lucide-react";
import {
  ORDER_STATUS_META,
  formatDueDate,
  formatQuantity,
} from "@/lib/constants";
import type { OrderStatus, OrderWithItems } from "@/types/database";

interface OrderCardProps {
  order: OrderWithItems;
  updatingId: string | null;
  onStatusChange: (orderId: string, nextStatus: OrderStatus) => void;
  onEdit: (order: OrderWithItems) => void;
  onDelete: (orderId: string) => void;
}

export function OrderCard({
  order,
  updatingId,
  onStatusChange,
  onEdit,
  onDelete,
}: OrderCardProps) {
  const statusMeta = ORDER_STATUS_META[order.status];
  const due = formatDueDate(order.due_date);
  const isBusy = updatingId === order.id;

  const totalBatches = order.order_items.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  return (
    <article className="rounded-3xl border border-border-warm bg-surface p-4 shadow-[0_2px_10px_-4px_rgba(44,30,22,0.08)] transition-shadow hover:shadow-[0_6px_18px_-6px_rgba(44,30,22,0.12)]">
      {/* Top Row: Customer + Status Badge */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-base font-semibold text-cocoa">
            {order.customer_name}
          </h2>
          <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
            <span
              className={`inline-flex items-center gap-1 font-medium ${
                due.isOverdue
                  ? "text-red-700"
                  : due.isUrgent
                  ? "text-terracotta"
                  : "text-cocoa-soft"
              }`}
            >
              <Calendar className="h-3.5 w-3.5" />
              {due.label}
              <span className="text-cocoa-muted">· {due.sublabel}</span>
            </span>
          </div>
        </div>

        <span
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${statusMeta.badgeClass}`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${statusMeta.dotClass}`} />
          {statusMeta.label}
        </span>
      </div>

      {/* Stacked Order Items */}
      <ul className="mt-3.5 space-y-1.5 rounded-2xl bg-cream/80 p-3">
        {order.order_items.map((item) => (
          <li
            key={item.id}
            className="flex items-center justify-between gap-2 text-sm"
          >
            <div className="flex min-w-0 items-center gap-2">
              <span className="inline-flex h-6 min-w-7 shrink-0 items-center justify-center rounded-lg bg-terracotta-soft px-1.5 text-xs font-bold text-terracotta">
                {formatQuantity(item.quantity)}×
              </span>
              <span className="truncate font-medium text-cocoa">
                {item.recipe.name}
              </span>
            </div>
          </li>
        ))}
      </ul>

      {/* Optional Notes */}
      {order.notes && (
        <div className="mt-3 flex items-start gap-2 rounded-xl border border-border-warm/70 bg-surface-muted/45 px-3 py-2 text-xs text-cocoa-soft">
          <StickyNote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cocoa-muted" />
          <p className="leading-relaxed">{order.notes}</p>
        </div>
      )}

      {/* Actions Row */}
      <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-border-warm/60 pt-3">
        <span className="text-xs text-cocoa-muted">
          {formatQuantity(totalBatches)}{" "}
          {totalBatches === 1 ? "batch" : "batches"}
        </span>

        <div className="flex items-center gap-2">
          {order.status !== "pending" && order.status !== "cancelled" && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onStatusChange(order.id, "pending")}
              title="Move back to pending"
              className="inline-flex h-9 items-center gap-1 rounded-xl border border-border-warm bg-surface px-2.5 text-xs font-medium text-cocoa-soft transition-colors hover:bg-surface-muted hover:text-cocoa disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Reopen</span>
            </button>
          )}

          {order.status === "cancelled" && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onStatusChange(order.id, "pending")}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border-warm bg-surface px-3 text-xs font-semibold text-cocoa transition-colors hover:bg-surface-muted disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restore
            </button>
          )}

          {statusMeta.next && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onStatusChange(order.id, statusMeta.next!)}
              className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold text-white shadow-xs transition-all active:scale-[0.98] disabled:opacity-60 ${
                order.status === "pending"
                  ? "bg-terracotta hover:bg-terracotta-dark"
                  : "bg-sage hover:bg-emerald-800"
              }`}
            >
              {order.status === "pending" ? (
                <Flame className="h-3.5 w-3.5" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5" />
              )}
              <span>{isBusy ? "Updating..." : statusMeta.nextLabel}</span>
              <ArrowRight className="h-3.5 w-3.5 opacity-80" />
            </button>
          )}

          <button
            type="button"
            disabled={isBusy}
            onClick={() => onEdit(order)}
            aria-label={`Edit order for ${order.customer_name}`}
            title="Edit order"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-cocoa-muted transition-colors hover:bg-surface-muted hover:text-cocoa disabled:opacity-50"
          >
            <Pencil className="h-4 w-4" />
          </button>

          <button
            type="button"
            disabled={isBusy}
            onClick={() => onDelete(order.id)}
            aria-label={`Delete order for ${order.customer_name}`}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-cocoa-muted transition-colors hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    </article>
  );
}