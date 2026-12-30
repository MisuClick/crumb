"use client";

import { useState } from "react";
import {
  ChevronDown,
  Clock,
  Flame,
  Pencil,
  Trash2,
  Layers,
  Tag,
  Package,
} from "lucide-react";
import type { RecipeWithIngredients } from "@/types/database";

interface RecipeCardProps {
  recipe: RecipeWithIngredients;
  onEdit: (recipe: RecipeWithIngredients) => void;
  onDelete: (recipe: RecipeWithIngredients) => void;
}

export function RecipeCard({ recipe, onEdit, onDelete }: RecipeCardProps) {
  const [expanded, setExpanded] = useState(false);

  const tagCount = recipe.recipe_ingredients.length;
  const packagingLines = (recipe.packaging_text ?? "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  return (
    <article className="overflow-hidden rounded-3xl border border-border-warm bg-surface shadow-[0_2px_10px_-4px_rgba(44,30,22,0.08)] transition-shadow hover:shadow-[0_6px_18px_-6px_rgba(44,30,22,0.12)]">
      {/* Clickable Summary Header */}
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        className="w-full p-4 text-left transition-colors hover:bg-cream/50"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-lg font-semibold leading-snug text-cocoa">
              {recipe.name}
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-cocoa-soft">
              <span className="inline-flex items-center gap-1">
                <Layers className="h-3.5 w-3.5 text-cocoa-muted" />
                Yields {recipe.base_yield}{" "}
                {recipe.base_yield === 1 ? "batch" : "batches"}
              </span>
              <span className="text-cocoa-muted">
                · {tagCount} shopping {tagCount === 1 ? "tag" : "tags"}
              </span>
            </div>
          </div>

          <span
            className={`mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-cream text-cocoa-soft transition-transform duration-200 ${
              expanded ? "rotate-180 bg-terracotta-soft text-terracotta" : ""
            }`}
          >
            <ChevronDown className="h-4 w-4" />
          </span>
        </div>

        {/* Cooking Time & Fire/Heat Badges */}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {recipe.cook_time && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/90 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-900">
              <Clock className="h-3.5 w-3.5 text-amber-700" />
              {recipe.cook_time}
            </span>
          )}
          {recipe.heat_setting && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-200/90 bg-orange-50 px-2.5 py-1 text-xs font-medium text-orange-900">
              <Flame className="h-3.5 w-3.5 text-terracotta" />
              {recipe.heat_setting}
            </span>
          )}
        </div>
      </button>

      {/* Expandable Full Details */}
      {expanded && (
        <div className="space-y-4 border-t border-border-warm/80 bg-cream/45 px-4 py-4">
          {/* Free-text Recipe Measurements */}
          {recipe.ingredients_text && (
            <div>
              <h3 className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-cocoa-soft">
                Recipe Measurements
              </h3>
              <ul className="space-y-1 rounded-2xl border border-border-warm/80 bg-surface p-3.5 text-sm leading-relaxed text-cocoa">
                {recipe.ingredients_text
                  .split(/\r?\n/)
                  .map((line) => line.trim())
                  .filter(Boolean)
                  .map((line, index) => (
                    <li
                      key={`${recipe.id}-line-${index}`}
                      className="flex items-start gap-2"
                    >
                      <span
                        aria-hidden="true"
                        className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-terracotta/70"
                      />
                      <span>{line}</span>
                    </li>
                  ))}
              </ul>
            </div>
          )}

          {/* Packaging */}
          {packagingLines.length > 0 && (
            <div>
              <h3 className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-cocoa-soft">
                <Package className="h-3.5 w-3.5 text-stone-600" />
                Packaging
              </h3>
              <ul className="space-y-1 rounded-2xl border border-border-warm/80 bg-surface p-3.5 text-sm leading-relaxed text-cocoa">
                {packagingLines.map((line, index) => (
                  <li
                    key={`${recipe.id}-pkg-${index}`}
                    className="flex items-start gap-2"
                  >
                    <span
                      aria-hidden="true"
                      className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-stone-400"
                    />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Instructions */}
          {recipe.instructions && (
            <div>
              <h3 className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-cocoa-soft">
                Baking Instructions
              </h3>
              <div className="rounded-2xl border border-border-warm/80 bg-surface p-3.5 text-xs leading-relaxed text-cocoa-soft whitespace-pre-line">
                {recipe.instructions}
              </div>
            </div>
          )}

          {/* Shopping Tags */}
          <div>
            <h3 className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-cocoa-soft">
              <Tag className="h-3 w-3 text-terracotta" />
              Shopping List Tags
            </h3>
            {tagCount === 0 ? (
              <p className="rounded-2xl border border-dashed border-border-warm bg-surface/70 px-3.5 py-2.5 text-xs text-cocoa-muted">
                No shopping tags linked yet. Edit this recipe to tag items for
                your grocery list.
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {recipe.recipe_ingredients.map((ri) => (
                  <span
                    key={ri.id}
                    className="inline-flex items-center gap-1 rounded-full border border-border-warm bg-surface px-2.5 py-1 text-xs font-medium text-cocoa"
                  >
                    {ri.ingredient.name}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => onEdit(recipe)}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border-warm bg-surface px-3.5 text-xs font-semibold text-cocoa transition-colors hover:bg-surface-muted"
            >
              <Pencil className="h-3.5 w-3.5 text-terracotta" />
              Edit Recipe
            </button>
            <button
              type="button"
              onClick={() => onDelete(recipe)}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-red-200 bg-surface px-3 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </button>
          </div>
        </div>
      )}
    </article>
  );
}
