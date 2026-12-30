import { Suspense } from "react";
import type { Metadata } from "next";
import { RecipesManager } from "@/components/recipes/RecipesManager";

export const metadata: Metadata = {
  title: "Recipes & Inventory",
};

export default function RecipesPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-2xl px-4 py-12 text-center text-sm text-cocoa-soft">
          Loading recipes...
        </div>
      }
    >
      <RecipesManager />
    </Suspense>
  );
}
