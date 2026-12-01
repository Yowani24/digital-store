"use client";

import { formatBRL } from "@/lib/format";
import {
  PRODUCT_CATEGORIES,
  type ProductCategory,
} from "../product-presentation";

export interface CategoryCount {
  category: ProductCategory;
  count: number;
}

export interface FormatCount {
  format: string;
  count: number;
}

export interface ProductFilterControlsProps {
  presentation: "sidebar" | "sheet";
  categoryCounts: CategoryCount[];
  selectedCategories: ProductCategory[];
  onToggleCategory: (category: ProductCategory) => void;
  priceBounds: [number, number];
  priceRange: [number, number];
  onPriceRangeChange: (range: [number, number]) => void;
  formatCounts: FormatCount[];
  selectedFormats: string[];
  onToggleFormat: (format: string) => void;
}

function FilterSection({
  title,
  children,
  presentation,
}: {
  title: string;
  children: React.ReactNode;
  presentation: "sidebar" | "sheet";
}) {
  return (
    <section
      className={
        presentation === "sidebar"
          ? "rounded-xl border border-slate-200 bg-white p-4"
          : "border-b border-slate-100 pb-5 last:border-b-0"
      }
    >
      <h3 className="mb-3 text-sm font-semibold text-slate-900">{title}</h3>
      {children}
    </section>
  );
}

export function ProductFilterControls({
  presentation,
  categoryCounts,
  selectedCategories,
  onToggleCategory,
  priceBounds,
  priceRange,
  onPriceRangeChange,
  formatCounts,
  selectedFormats,
  onToggleFormat,
}: ProductFilterControlsProps) {
  const [minBound, maxBound] = priceBounds;
  const [minPrice, maxPrice] = priceRange;
  const sliderMax = Math.max(maxBound, minBound + 100);
  const range = maxBound - minBound;
  const minPercent = range === 0 ? 0 : ((minPrice - minBound) / range) * 100;
  const maxPercent = range === 0 ? 100 : ((maxPrice - minBound) / range) * 100;
  const isSidebar = presentation === "sidebar";

  const changeMinPrice = (value: number) => {
    onPriceRangeChange([Math.min(value, maxPrice), maxPrice]);
  };
  const changeMaxPrice = (value: number) => {
    onPriceRangeChange([minPrice, Math.max(value, minPrice)]);
  };

  return (
    <div className={isSidebar ? "space-y-4" : "space-y-5 px-5 py-5"}>
      <FilterSection title="Categoria" presentation={presentation}>
        <div className="hidden space-y-2 lg:block">
          {PRODUCT_CATEGORIES.map((category) => {
            const count =
              categoryCounts.find((item) => item.category === category)
                ?.count ?? 0;

            return (
              <label
                key={category}
                className="flex cursor-pointer items-center gap-2 text-sm text-slate-600"
              >
                <input
                  type="checkbox"
                  checked={selectedCategories.includes(category)}
                  onChange={() => onToggleCategory(category)}
                  className="h-4 w-4 rounded border-slate-300 accent-indigo-600"
                />
                <span className="min-w-0 flex-1">{category}</span>
                <span className="text-xs text-slate-400">{count}</span>
              </label>
            );
          })}
        </div>
        <div className="flex flex-nowrap gap-2 overflow-x-auto pb-1 lg:hidden">
          {PRODUCT_CATEGORIES.map((category) => {
            const selected = selectedCategories.includes(category);

            return (
              <button
                key={category}
                type="button"
                aria-pressed={selected}
                onClick={() => onToggleCategory(category)}
                className={`shrink-0 rounded-full border px-3 py-2 text-sm transition-colors ${
                  selected
                    ? "border-indigo-600 bg-indigo-600 text-white"
                    : "border-slate-200 bg-white text-slate-600 hover:border-indigo-300"
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>
      </FilterSection>

      <FilterSection title="Preço" presentation={presentation}>
        {maxBound > minBound ? (
          <>
            <div className="relative mt-2 h-6">
              <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-slate-200" />
              <div
                className="absolute top-1/2 h-1 -translate-y-1/2 rounded-full bg-indigo-500"
                style={{
                  left: `${minPercent}%`,
                  right: `${100 - maxPercent}%`,
                }}
              />
              <input
                type="range"
                aria-label="Preço mínimo"
                min={minBound}
                max={sliderMax}
                step={1}
                value={minPrice}
                onChange={(event) =>
                  changeMinPrice(Number(event.currentTarget.value))
                }
                className="price-range-thumb absolute inset-0 z-20 h-full w-full cursor-pointer"
              />
              <input
                type="range"
                aria-label="Preço máximo"
                min={minBound}
                max={sliderMax}
                step={1}
                value={maxPrice}
                onChange={(event) =>
                  changeMaxPrice(Number(event.currentTarget.value))
                }
                className="price-range-thumb absolute inset-0 z-10 h-full w-full cursor-pointer"
              />
            </div>
            <div className="mt-1 flex justify-between text-xs text-slate-500">
              <span>{formatBRL(minBound)}</span>
              <span>{formatBRL(maxBound)}</span>
            </div>
            <div className="mt-3 hidden grid-cols-2 gap-2 lg:grid">
              <label className="text-xs text-slate-500">
                Mín.
                <input
                  type="number"
                  aria-label="Preço mínimo em reais"
                  min={minBound / 100}
                  max={maxPrice / 100}
                  step="0.01"
                  value={(minPrice / 100).toFixed(2)}
                  onChange={(event) => {
                    const value = Number(event.currentTarget.value);
                    if (Number.isFinite(value)) {
                      changeMinPrice(
                        Math.max(minBound, Math.round(value * 100)),
                      );
                    }
                  }}
                  className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-2 text-sm text-slate-700 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                />
              </label>
              <label className="text-xs text-slate-500">
                Máx.
                <input
                  type="number"
                  aria-label="Preço máximo em reais"
                  min={minPrice / 100}
                  max={maxBound / 100}
                  step="0.01"
                  value={(maxPrice / 100).toFixed(2)}
                  onChange={(event) => {
                    const value = Number(event.currentTarget.value);
                    if (Number.isFinite(value)) {
                      changeMaxPrice(
                        Math.min(maxBound, Math.round(value * 100)),
                      );
                    }
                  }}
                  className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-2 text-sm text-slate-700 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                />
              </label>
            </div>
          </>
        ) : (
          <p className="text-xs leading-5 text-slate-500">
            {maxBound === minBound
              ? "Os produtos disponíveis têm o mesmo preço."
              : "Não há produtos para filtrar por preço."}
          </p>
        )}
      </FilterSection>

      <FilterSection title="Avaliação" presentation={presentation}>
        <p className="text-xs leading-5 text-slate-500">
          As avaliações dos produtos ainda não estão disponíveis.
        </p>
      </FilterSection>

      <FilterSection title="Formato" presentation={presentation}>
        {formatCounts.length > 0 ? (
          <>
            <div className="hidden space-y-2 lg:block">
              {formatCounts.map(({ format, count }) => (
                <label
                  key={format}
                  className="flex cursor-pointer items-center gap-2 text-sm text-slate-600"
                >
                  <input
                    type="checkbox"
                    checked={selectedFormats.includes(format)}
                    onChange={() => onToggleFormat(format)}
                    className="h-4 w-4 rounded border-slate-300 accent-indigo-600"
                  />
                  <span className="min-w-0 flex-1">{format}</span>
                  <span className="text-xs text-slate-400">{count}</span>
                </label>
              ))}
            </div>
            <div className="flex flex-wrap gap-2 lg:hidden">
              {formatCounts.map(({ format }) => {
                const selected = selectedFormats.includes(format);

                return (
                  <button
                    key={format}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onToggleFormat(format)}
                    className={`rounded-full border px-3 py-2 text-sm transition-colors ${
                      selected
                        ? "border-indigo-600 bg-indigo-600 text-white"
                        : "border-slate-200 bg-white text-slate-600 hover:border-indigo-300"
                    }`}
                  >
                    {format}
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <p className="text-xs leading-5 text-slate-500">
            Nenhum formato identificado nos produtos.
          </p>
        )}
      </FilterSection>
    </div>
  );
}
