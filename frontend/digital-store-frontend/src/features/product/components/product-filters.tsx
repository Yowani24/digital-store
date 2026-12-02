"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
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

type SliderThumb = "min" | "max";

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

const priceToPercent = (price: number, min: number, max: number) => {
  if (min > 0 && max > min) {
    return (Math.log(price / min) / Math.log(max / min)) * 100;
  }
  return ((price - min) / (max - min)) * 100;
};

const percentToPrice = (percent: number, min: number, max: number) => {
  const ratio = clamp(percent / 100, 0, 1);
  if (min > 0 && max > min) {
    return Math.round(min * Math.pow(max / min, ratio));
  }
  return Math.round(min + ratio * (max - min));
};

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
  const range = maxBound - minBound;
  const minPercent =
    range === 0 ? 0 : priceToPercent(minPrice, minBound, maxBound);
  const maxPercent =
    range === 0 ? 100 : priceToPercent(maxPrice, minBound, maxBound);
  const isSidebar = presentation === "sidebar";
  const sliderRef = useRef<HTMLDivElement>(null);
  const [draggingThumb, setDraggingThumb] = useState<SliderThumb | null>(null);

  const changeMinPrice = (value: number) => {
    onPriceRangeChange([clamp(value, minBound, maxPrice), maxPrice]);
  };
  const changeMaxPrice = (value: number) => {
    onPriceRangeChange([minPrice, clamp(value, minPrice, maxBound)]);
  };

  const getPercentAtPosition = (clientX: number) => {
    const bounds = sliderRef.current?.getBoundingClientRect();
    if (!bounds || bounds.width === 0) return 0;
    return ((clientX - bounds.left) / bounds.width) * 100;
  };

  const updateFromPointer = (thumb: SliderThumb, clientX: number) => {
    const value = percentToPrice(
      getPercentAtPosition(clientX),
      minBound,
      maxBound,
    );
    if (thumb === "min") changeMinPrice(value);
    else changeMaxPrice(value);
  };

  const handleSliderPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;

    const target = event.target as HTMLElement;
    const clickedThumb = target.closest<HTMLElement>("[data-price-thumb]")
      ?.dataset.priceThumb;
    const clickedPercent = getPercentAtPosition(event.clientX);
    const thumb: SliderThumb =
      clickedThumb === "min" || clickedThumb === "max"
        ? clickedThumb
        : Math.abs(clickedPercent - minPercent) <
            Math.abs(clickedPercent - maxPercent)
          ? "min"
          : "max";

    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    setDraggingThumb(thumb);
    updateFromPointer(thumb, event.clientX);
  };

  const handleSliderPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (draggingThumb) updateFromPointer(draggingThumb, event.clientX);
  };

  const handleSliderPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    setDraggingThumb(null);
  };

  const handleSliderKeyDown = (
    thumb: SliderThumb,
    event: KeyboardEvent<HTMLButtonElement>,
  ) => {
    const currentPrice = thumb === "min" ? minPrice : maxPrice;
    const step = event.shiftKey ? 1000 : 100;
    let nextPrice = currentPrice;

    switch (event.key) {
      case "ArrowRight":
      case "ArrowUp":
        nextPrice += step;
        break;
      case "ArrowLeft":
      case "ArrowDown":
        nextPrice -= step;
        break;
      case "Home":
        nextPrice = thumb === "min" ? minBound : minPrice;
        break;
      case "End":
        nextPrice = thumb === "max" ? maxBound : maxPrice;
        break;
      default:
        return;
    }

    event.preventDefault();
    if (thumb === "min") changeMinPrice(nextPrice);
    else changeMaxPrice(nextPrice);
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
        <div className="scrollBarStyles flex flex-nowrap gap-2 overflow-x-auto pb-1 lg:hidden">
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
            <div className="mb-1 flex justify-between text-xs font-medium text-slate-700">
              <span>{formatBRL(minPrice)}</span>
              <span>{formatBRL(maxPrice)}</span>
            </div>
            <div
              ref={sliderRef}
              className="relative mt-2 h-8 touch-none select-none"
              onPointerDown={handleSliderPointerDown}
              onPointerMove={handleSliderPointerMove}
              onPointerUp={handleSliderPointerUp}
              onPointerCancel={handleSliderPointerUp}
            >
              <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-slate-200" />
              <div
                className="absolute top-1/2 h-1 -translate-y-1/2 rounded-full bg-indigo-500"
                style={{
                  left: `${minPercent}%`,
                  right: `${100 - maxPercent}%`,
                }}
              />
              {(["min", "max"] as const).map((thumb) => {
                const isMin = thumb === "min";
                const price = isMin ? minPrice : maxPrice;
                const percent = isMin ? minPercent : maxPercent;

                return (
                  <button
                    key={thumb}
                    type="button"
                    role="slider"
                    data-price-thumb={thumb}
                    aria-label={isMin ? "Preço mínimo" : "Preço máximo"}
                    aria-valuemin={isMin ? minBound : minPrice}
                    aria-valuemax={isMin ? maxPrice : maxBound}
                    aria-valuenow={price}
                    aria-valuetext={formatBRL(price)}
                    onKeyDown={(event) => handleSliderKeyDown(thumb, event)}
                    className={`absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-indigo-600 shadow-[0_0_0_1px_#4f46e5] outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-2 ${
                      draggingThumb === thumb ? "cursor-grabbing" : "cursor-grab"
                    }`}
                    style={{
                      left: `${percent}%`,
                      zIndex:
                        draggingThumb === thumb || thumb === "max" ? 20 : 10,
                    }}
                  />
                );
              })}
            </div>
            <div className="mt-1 flex justify-between text-[11px] text-slate-400">
              <span>De {formatBRL(minBound)}</span>
              <span>Até {formatBRL(maxBound)}</span>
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
