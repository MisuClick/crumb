"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ClipboardList, ShoppingBasket, BookOpen } from "lucide-react";

const NAV_ITEMS = [
  { href: "/", label: "Orders", icon: ClipboardList },
  { href: "/shopping-list", label: "Shopping", icon: ShoppingBasket },
  { href: "/recipes", label: "Recipes", icon: BookOpen },
] as const;

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-0 inset-x-0 z-40 border-t border-border-warm bg-surface/95 backdrop-blur-md"
    >
      <div className="mx-auto flex max-w-2xl items-center justify-around px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const isActive =
            href === "/" ? pathname === "/" : pathname.startsWith(href);

          return (
            <Link
              key={href}
              href={href}
              className={`group flex min-w-[84px] flex-col items-center gap-1 rounded-2xl px-4 py-1.5 text-xs font-medium transition-colors ${
                isActive
                  ? "text-terracotta"
                  : "text-cocoa-muted hover:text-cocoa"
              }`}
            >
              <span
                className={`flex h-8 w-12 items-center justify-center rounded-full transition-all ${
                  isActive
                    ? "bg-terracotta-soft text-terracotta"
                    : "group-hover:bg-surface-muted"
                }`}
              >
                <Icon className="h-5 w-5" strokeWidth={isActive ? 2.3 : 1.9} />
              </span>
              <span>{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
