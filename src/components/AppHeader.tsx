"use client";

import type { ReactNode } from "react";
import { ChefHat, Database } from "lucide-react";
import { isSupabaseConfigured } from "@/lib/supabase";

interface AppHeaderProps {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}

export function AppHeader({ title, subtitle, action }: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-border-warm/80 bg-cream/92 backdrop-blur-md">
      <div className="mx-auto flex max-w-2xl items-center justify-between gap-3 px-4 py-3.5">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-terracotta text-white shadow-xs">
              <ChefHat className="h-4 w-4" strokeWidth={2.2} />
            </span>
            <h1 className="truncate font-display text-xl font-semibold tracking-tight text-cocoa">
              {title}
            </h1>
            {!isSupabaseConfigured && (
              <span
                title="Using local browser storage because Supabase env vars are not configured yet"
                className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-800"
              >
                <Database className="h-2.5 w-2.5" />
                Demo
              </span>
            )}
          </div>
          {subtitle && (
            <p className="mt-0.5 truncate pl-9 text-xs text-cocoa-soft">
              {subtitle}
            </p>
          )}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
    </header>
  );
}
