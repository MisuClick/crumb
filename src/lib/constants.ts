import type { OrderStatus } from "@/types/database";

export const DEFAULT_CATEGORIES = [
  "Dry Goods",
  "Dairy & Eggs",
  "Packaging",
] as const;

export const COMMON_UNITS = [
  "g",
  "kg",
  "ml",
  "L",
  "pcs",
  "pc",
  "tsp",
  "tbsp",
  "cup",
  "box",
] as const;

export const ORDER_STATUS_META: Record<
  OrderStatus,
  {
    label: string;
    next?: OrderStatus;
    nextLabel?: string;
    badgeClass: string;
    dotClass: string;
  }
> = {
  pending: {
    label: "Pending",
    next: "baking",
    nextLabel: "Start Baking",
    badgeClass: "bg-amber-100/90 text-amber-900 border-amber-200",
    dotClass: "bg-amber-500",
  },
  baking: {
    label: "Baking",
    next: "completed",
    nextLabel: "Mark Done",
    badgeClass: "bg-orange-100/90 text-orange-900 border-orange-200",
    dotClass: "bg-orange-500",
  },
  completed: {
    label: "Completed",
    badgeClass: "bg-emerald-100/90 text-emerald-900 border-emerald-200",
    dotClass: "bg-emerald-600",
  },
  cancelled: {
    label: "Cancelled",
    badgeClass: "bg-stone-200/80 text-stone-700 border-stone-300",
    dotClass: "bg-stone-500",
  },
};

export function getCategorySortIndex(category: string): number {
  const idx = DEFAULT_CATEGORIES.findIndex(
    (c) => c.toLowerCase() === category.toLowerCase()
  );
  return idx === -1 ? DEFAULT_CATEGORIES.length : idx;
}

export function sortCategories(categories: string[]): string[] {
  return [...categories].sort((a, b) => {
    const ia = getCategorySortIndex(a);
    const ib = getCategorySortIndex(b);
    if (ia !== ib) return ia - ib;
    return a.localeCompare(b);
  });
}

export function formatQuantity(value: number): string {
  const num = Number(value);
  if (!Number.isFinite(num)) return "0";
  if (Math.abs(num - Math.round(num)) < 1e-6) {
    return Math.round(num).toLocaleString();
  }
  return num.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

export function formatWithUnit(quantity: number, unit: string): string {
  const formatted = formatQuantity(quantity);
  const compactUnits = new Set(["g", "kg", "ml", "l", "L"]);
  return compactUnits.has(unit) ? `${formatted}${unit}` : `${formatted} ${unit}`;
}

export function getTodayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function getRelativeISO(daysFromNow: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function formatDueDate(dateStr: string): {
  label: string;
  sublabel: string;
  isUrgent: boolean;
  isOverdue: boolean;
} {
  const [year, month, day] = dateStr.split("-").map(Number);
  const target = new Date(year, (month ?? 1) - 1, day ?? 1);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.round(
    (target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
  );

  const formatted = target.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });

  if (diffDays < 0) {
    return {
      label: formatted,
      sublabel: `${Math.abs(diffDays)}d overdue`,
      isUrgent: true,
      isOverdue: true,
    };
  }
  if (diffDays === 0) {
    return {
      label: "Today",
      sublabel: formatted,
      isUrgent: true,
      isOverdue: false,
    };
  }
  if (diffDays === 1) {
    return {
      label: "Tomorrow",
      sublabel: formatted,
      isUrgent: true,
      isOverdue: false,
    };
  }
  return {
    label: formatted,
    sublabel: `In ${diffDays} days`,
    isUrgent: diffDays <= 2,
    isOverdue: false,
  };
}
