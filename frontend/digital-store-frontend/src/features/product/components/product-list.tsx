"use client";

import React, { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Box,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { parseAsString, useQueryState } from "nuqs";
import { CustomModal } from "@/components/ui/custom-modal";
import { formatBRL } from "@/lib/format";
import type { ProductInterface } from "@/service/product/product-interface";
import { getCategories } from "@/service/product/product-service";
import { fetchProducts } from "../queries";
import {
  getPaidSalesCount,
  getProductCategory,
  type ProductCategory,
} from "../product-presentation";
import { ProductCard } from "./product-card";
import { ProductFilterControls, type CategoryCount } from "./product-filters";

type SortOrder =
  | "best-selling"
  | "top-rated"
  | "price-asc"
  | "price-desc"
  | "newest";
type PriceRange = [number, number];

const PAGE_SIZE = 6;

export interface ProductListProps {
  onSelectProduct?: (product: ProductInterface) => void;
}

export default function ProductList({ onSelectProduct }: ProductListProps) {
  const { data: products = [], isError: productsError } =
    useQuery(fetchProducts());
  const categoriesQuery = useQuery({
    queryKey: ["categories"],
    queryFn: getCategories,
  });
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useQueryState(
    "q",
    parseAsString.withDefault(""),
  );
  const [selectedCategories, setSelectedCategories] = useState<
    ProductCategory[]
  >([]);
  const [priceRangeState, setPriceRangeState] = useState<PriceRange | null>(
    null,
  );
  const [sortOrder, setSortOrder] = useState<SortOrder>("best-selling");
  const [pagination, setPagination] = useState({ filterKey: "", page: 1 });

  const priceBounds = useMemo<PriceRange>(() => {
    const prices = products
      .filter((product) => product.active)
      .map((product) => product.priceCents);

    return prices.length > 0
      ? [Math.min(...prices), Math.max(...prices)]
      : [0, 0];
  }, [products]);
  const priceRange = priceRangeState ?? priceBounds;
  const hasPriceFilter =
    priceRange[0] !== priceBounds[0] || priceRange[1] !== priceBounds[1];

  const searchFilteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return products.filter((product) => {
      if (!product.active) return false;
      if (!query) return true;

      return (
        product.name.toLowerCase().includes(query) ||
        product.description.toLowerCase().includes(query) ||
        product.category.name.toLowerCase().includes(query) ||
        product.store.name.toLowerCase().includes(query)
      );
    });
  }, [products, searchQuery]);

  const categoryCounts = useMemo<CategoryCount[]>(
    () =>
      (categoriesQuery.data ?? []).map(({ name }) => ({
        category: name,
        count: searchFilteredProducts.filter(
          (product) => getProductCategory(product) === name,
        ).length,
      })),
    [categoriesQuery.data, searchFilteredProducts],
  );

  const filteredProducts = useMemo(() => {
    const filtered = searchFilteredProducts
      .filter((product) => {
        if (
          selectedCategories.length > 0 &&
          !selectedCategories.includes(getProductCategory(product))
        ) {
          return false;
        }
        if (
          product.priceCents < priceRange[0] ||
          product.priceCents > priceRange[1]
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortOrder === "top-rated") {
          return (
            (b.averageRating ?? 0) - (a.averageRating ?? 0) ||
            b.reviewsCount - a.reviewsCount
          );
        }
        if (sortOrder === "price-asc") return a.priceCents - b.priceCents;
        if (sortOrder === "price-desc") return b.priceCents - a.priceCents;
        if (sortOrder === "newest") {
          return Date.parse(b.createdAt) - Date.parse(a.createdAt);
        }

        return (
          getPaidSalesCount(b) - getPaidSalesCount(a) ||
          Date.parse(b.createdAt) - Date.parse(a.createdAt)
        );
      });

    return filtered;
  }, [priceRange, searchFilteredProducts, selectedCategories, sortOrder]);

  const pageFilterKey = JSON.stringify([
    searchQuery,
    selectedCategories,
    priceRange[0],
    priceRange[1],
    sortOrder,
  ]);
  const pageCount = Math.ceil(filteredProducts.length / PAGE_SIZE);
  const currentPage = Math.min(
    pagination.filterKey === pageFilterKey ? pagination.page : 1,
    Math.max(pageCount, 1),
  );
  const setCurrentPage = (page: number) =>
    setPagination({ filterKey: pageFilterKey, page });
  const pageProducts = filteredProducts.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );
  const activeFilterCount =
    selectedCategories.length + (hasPriceFilter ? 1 : 0);
  const hasActiveFilters = activeFilterCount > 0 || searchQuery.trim() !== "";

  const activeChips: {
    key: string;
    label: string;
    onRemove: () => void;
  }[] = [
    ...selectedCategories.map((category) => ({
      key: `category-${category}`,
      label: category,
      onRemove: () =>
        setSelectedCategories((current) =>
          current.filter((value) => value !== category),
        ),
    })),
    ...(hasPriceFilter
      ? [
          {
            key: "price",
            label:
              priceRange[0] === priceBounds[0]
                ? `Até ${formatBRL(priceRange[1])}`
                : `${formatBRL(priceRange[0])} a ${formatBRL(priceRange[1])}`,
            onRemove: () => setPriceRangeState(null),
          },
        ]
      : []),
    ...(searchQuery.trim()
      ? [
          {
            key: "search",
            label: `Busca: ${searchQuery.trim()}`,
            onRemove: () => setSearchQuery(""),
          },
        ]
      : []),
  ];

  const clearFilters = () => {
    setSelectedCategories([]);
    setPriceRangeState(null);
    setSearchQuery("");
  };

  const toggleCategory = (category: ProductCategory) => {
    setSelectedCategories((current) =>
      current.includes(category)
        ? current.filter((value) => value !== category)
        : [...current, category],
    );
  };

  const filterControls = (presentation: "sidebar" | "sheet") => (
    <ProductFilterControls
      presentation={presentation}
      categoryCounts={categoryCounts}
      selectedCategories={selectedCategories}
      onToggleCategory={toggleCategory}
      priceBounds={priceBounds}
      priceRange={priceRange}
      onPriceRangeChange={setPriceRangeState}
    />
  );

  const visiblePages = Array.from(
    new Set(
      [1, currentPage - 1, currentPage, currentPage + 1, pageCount].filter(
        (page) => page >= 1 && page <= pageCount,
      ),
    ),
  ).sort((a, b) => a - b);

  return (
    <div>
      <CustomModal
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        title="Filtros"
        variant="bottom-sheet"
        size="lg"
      >
        <div className="flex flex-col">
          {filterControls("sheet")}
          <div className="sticky bottom-0 grid grid-cols-2 gap-3 border-t border-slate-100 bg-white p-4">
            <button
              type="button"
              onClick={clearFilters}
              className="h-11 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
            >
              Limpar
            </button>
            <button
              type="button"
              onClick={() => setFiltersOpen(false)}
              className="h-11 rounded-xl bg-indigo-600 text-sm font-semibold text-white transition-colors hover:bg-indigo-700"
            >
              Aplicar filtros
            </button>
          </div>
        </div>
      </CustomModal>

      {/* <section className="relative bg-linear-to-r from-indigo-100 via-sky-50 to-cyan-50 px-4 py-10 text-center sm:px-6 sm:py-11">
        <div className="mx-auto max-w-3xl">
          <h1 className="mx-auto max-w-3xl text-2xl font-extrabold leading-tight tracking-tight text-[#272357] sm:text-3xl">
            Tudo o que você procura em um só lugar
          </h1>
          <p className="mx-auto mt-2 max-w-2xl text-sm leading-6 text-slate-600 sm:text-base">
            Encontre produtos digitais e físicos para o seu dia a dia.
          </p>
        </div>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-linear-to-b from-transparent to-slate-50"
        />
      </section> */}

      <section className="relative overflow-hidden bg-linear-to-b from-rose-50 via-emerald-50 to-sky-100 px-4 py-16 text-center sm:px-6 sm:py-20">
        {/* Festive fonts */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" />
        <link
          href="https://fonts.googleapis.com/css2?family=Pinyon+Script&display=swap"
          rel="stylesheet"
        />

        <style>{`
    @keyframes festive-fall {
      0%   { transform: translateY(-120%) translateX(0) rotate(0deg); opacity: 0; }
      10%  { opacity: 1; }
      100% { transform: translateY(120vh) translateX(30px) rotate(220deg); opacity: 0; }
    }
    @keyframes festive-twinkle {
      0%, 100% { opacity: 0.2; transform: scale(0.8); }
      50%      { opacity: 1;   transform: scale(1.2); }
    }
    @keyframes festive-glow {
      0%, 100% { opacity: 0.3; transform: scale(1); }
      50%      { opacity: 0.55; transform: scale(1.1); }
    }
    @keyframes festive-sway {
      0%, 100% { transform: rotate(-6deg); }
      50%      { transform: rotate(6deg); }
    }
    @keyframes festive-drift {
      0%   { transform: translateX(-10%); }
      100% { transform: translateX(10%); }
    }
    @keyframes festive-light {
      0%, 100% { opacity: 0.35; filter: drop-shadow(0 0 0 transparent); }
      50%      { opacity: 1;   filter: drop-shadow(0 0 6px currentColor); }
    }
    @keyframes festive-sparkle {
      0%, 100% { opacity: 0; transform: scale(0.5); }
      50%      { opacity: 1; transform: scale(1); }
    }
    .animate-festive-fall    { animation: festive-fall 12s linear infinite; }
    .animate-festive-twinkle { animation: festive-twinkle 3.5s ease-in-out infinite; }
    .animate-festive-glow    { animation: festive-glow 7s ease-in-out infinite; }
    .animate-festive-sway    { animation: festive-sway 5s ease-in-out infinite; transform-origin: top center; }
    .animate-festive-drift   { animation: festive-drift 18s ease-in-out infinite alternate; }
    .animate-festive-light   { animation: festive-light 2.4s ease-in-out infinite; }
    .animate-festive-sparkle { animation: festive-sparkle 2.8s ease-in-out infinite; }
    .font-festive            { font-family: 'Playfair Display', 'Iowan Old Style', 'Palatino Linotype', Georgia, serif; }
    .font-festive-body       { font-family: 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; }
    @media (prefers-reduced-motion: reduce) {
      .animate-festive-fall, .animate-festive-twinkle, .animate-festive-glow,
      .animate-festive-sway, .animate-festive-drift, .animate-festive-light,
      .animate-festive-sparkle { animation: none; }
    }
  `}</style>

        {/* ================= BACKGROUND ART LAYER ================= */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          {/* Aurora glow bands */}
          <div className="animate-festive-glow absolute -top-32 left-1/4 h-80 w-xl -translate-x-1/2 rounded-full bg-rose-300/35 blur-3xl" />
          <div
            className="animate-festive-glow absolute -top-24 right-1/4 h-72 w-120 translate-x-1/2 rounded-full bg-emerald-300/30 blur-3xl"
            style={{ animationDelay: "2s" }}
          />

          {/* Snow mound at bottom */}
          <svg
            className="absolute inset-x-0 bottom-0 h-16 w-full text-white/70"
            viewBox="0 0 1440 80"
            preserveAspectRatio="none"
          >
            <path
              fill="currentColor"
              d="M0,64 C180,20 360,20 540,48 C720,76 900,20 1080,32 C1260,44 1350,60 1440,48 L1440,80 L0,80 Z"
            />
          </svg>

          {/* Twinkling garland of lights across the top */}
          <svg
            className="absolute inset-x-0 top-0 h-24 w-full"
            viewBox="0 0 1440 96"
            preserveAspectRatio="none"
          >
            <path
              d="M0,20 Q360,80 720,20 T1440,20"
              fill="none"
              stroke="rgba(39,35,87,0.15)"
              strokeWidth="1.5"
            />
          </svg>
          {[
            { left: "6%", delay: "0s", color: "text-rose-400" },
            { left: "16%", delay: "0.4s", color: "text-amber-400" },
            { left: "28%", delay: "0.8s", color: "text-emerald-400" },
            { left: "40%", delay: "1.2s", color: "text-sky-400" },
            { left: "52%", delay: "0.2s", color: "text-rose-400" },
            { left: "64%", delay: "0.6s", color: "text-amber-400" },
            { left: "76%", delay: "1.0s", color: "text-emerald-400" },
            { left: "88%", delay: "1.4s", color: "text-sky-400" },
          ].map((l, i) => (
            <span
              key={i}
              className={`animate-festive-light absolute top-6 ${l.color} select-none`}
              style={{ left: l.left, animationDelay: l.delay }}
            >
              <svg
                width="10"
                height="14"
                viewBox="0 0 10 14"
                fill="currentColor"
              >
                <circle cx="5" cy="8" r="4" />
                <rect x="4" y="0" width="2" height="4" />
              </svg>
            </span>
          ))}

          {/* Swaying ornaments top-left and top-right */}
          <div className="animate-festive-sway absolute left-[6%] top-0 hidden sm:block">
            <div className="h-16 w-px bg-linear-to-b from-transparent to-emerald-400/60" />
            <div className="h-6 w-6 -translate-x-1/2 rounded-full bg-linear-to-br from-emerald-400 to-emerald-600 shadow-md ring-2 ring-white/60" />
          </div>
          <div
            className="animate-festive-sway absolute right-[8%] top-0 hidden sm:block"
            style={{ animationDelay: "1.2s" }}
          >
            <div className="h-20 w-px bg-linear-to-b from-transparent to-rose-400/60" />
            <div className="h-7 w-7 -translate-x-1/2 rounded-full bg-linear-to-br from-rose-400 to-rose-600 shadow-md ring-2 ring-white/60" />
          </div>

          {/* Sleigh silhouette drifting */}
          <svg
            className="animate-festive-drift absolute right-[12%] top-10 h-10 w-20 text-[#272357]/20"
            viewBox="0 0 120 60"
            fill="currentColor"
          >
            <path d="M10,45 Q10,35 20,35 L95,35 Q108,35 108,45 L108,50 L95,50 L95,45 L20,45 L20,50 L10,50 Z" />
            <path d="M25,35 L35,20 Q38,17 42,20 L50,35 Z" />
            <path d="M55,35 L60,22 Q62,20 64,22 L70,35 Z" />
            <circle cx="100" cy="30" r="2" />
            <circle cx="90" cy="28" r="2" />
          </svg>

          {/* Large soft snow bokeh */}
          <div className="absolute left-[10%] top-[40%] h-40 w-40 rounded-full bg-white/40 blur-2xl" />
          <div className="absolute right-[14%] top-[55%] h-56 w-56 rounded-full bg-white/35 blur-3xl" />

          {/* Falling snowflakes — layered sizes */}
          {[
            {
              left: "5%",
              size: "text-2xl",
              color: "text-white",
              delay: "0s",
              dur: "14s",
            },
            {
              left: "14%",
              size: "text-xs",
              color: "text-sky-200",
              delay: "3s",
              dur: "11s",
            },
            {
              left: "24%",
              size: "text-sm",
              color: "text-white",
              delay: "6s",
              dur: "16s",
            },
            {
              left: "36%",
              size: "text-lg",
              color: "text-emerald-200",
              delay: "1s",
              dur: "13s",
            },
            {
              left: "48%",
              size: "text-xs",
              color: "text-white",
              delay: "8s",
              dur: "12s",
            },
            {
              left: "58%",
              size: "text-base",
              color: "text-sky-200",
              delay: "2s",
              dur: "15s",
            },
            {
              left: "68%",
              size: "text-sm",
              color: "text-white",
              delay: "5s",
              dur: "10s",
            },
            {
              left: "78%",
              size: "text-2xl",
              color: "text-rose-200",
              delay: "7s",
              dur: "17s",
            },
            {
              left: "88%",
              size: "text-xs",
              color: "text-white",
              delay: "4s",
              dur: "12s",
            },
            {
              left: "94%",
              size: "text-base",
              color: "text-emerald-200",
              delay: "9s",
              dur: "14s",
            },
          ].map((s, i) => (
            <span
              key={i}
              className={`animate-festive-fall absolute top-0 ${s.size} ${s.color} select-none opacity-90`}
              style={{
                left: s.left,
                animationDelay: s.delay,
                animationDuration: s.dur,
              }}
            >
              ❄
            </span>
          ))}

          {/* Twinkling sparkles near headline */}
          <span className="animate-festive-twinkle absolute left-[30%] top-1/3 text-xl text-amber-300">
            ✦
          </span>
          <span
            className="animate-festive-twinkle absolute right-[30%] top-1/3 text-lg text-rose-300"
            style={{ animationDelay: "1s" }}
          >
            ✦
          </span>
          <span
            className="animate-festive-twinkle absolute left-[20%] bottom-1/4 text-sm text-emerald-300"
            style={{ animationDelay: "0.5s" }}
          >
            ✦
          </span>
          <span
            className="animate-festive-twinkle absolute right-[20%] bottom-1/4 text-sm text-sky-300"
            style={{ animationDelay: "1.5s" }}
          >
            ✦
          </span>
        </div>

        {/* ================= CONTENT ================= */}
        <div className="relative mx-auto max-w-3xl">
          <p className="sm:mb-4 flex-col sm:flex-row inline-flex items-center gap-2 rounded-full px-4 sm:py-2">
            <span className="text-4xl leading-none">🎄</span>
            <span className="font-['Pinyon_Script',Georgia,serif] text-6xl leading-none text-rose-600">
              Especial de Natal
            </span>
          </p>
        </div>

        {/* Bottom fade into page background */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-16 bg-linear-to-b from-transparent to-slate-50"
        />
      </section>

      <section
        id="explorar"
        className="scroll-mt-24 bg-slate-50 px-4 py-5 sm:px-6 sm:py-7"
      >
        <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[230px_minmax(0,1fr)] lg:gap-7">
          <aside className="hidden space-y-4 self-start lg:sticky lg:top-24 lg:block">
            <section className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-900">
                  Filtros ativos
                </h2>
                <button
                  type="button"
                  disabled={!hasActiveFilters}
                  onClick={clearFilters}
                  className="text-xs font-medium text-indigo-600 transition-colors hover:text-indigo-800 disabled:cursor-default disabled:text-slate-400"
                >
                  Limpar tudo
                </button>
              </div>
              {activeChips.length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {activeChips.map(({ key, label, onRemove }) => (
                    <ActiveFilterChip
                      key={key}
                      label={label}
                      onRemove={onRemove}
                    />
                  ))}
                </div>
              ) : (
                <p className="mt-2 text-xs text-slate-500">
                  Nenhum filtro aplicado.
                </p>
              )}
            </section>

            {filterControls("sidebar")}
          </aside>

          <div className="min-w-0">
            <div className="flex min-h-10 items-center justify-between gap-3">
              <p
                aria-live="polite"
                className="min-w-0 text-sm text-slate-600 sm:text-base"
              >
                <span className="font-semibold text-slate-900">
                  {filteredProducts.length}
                </span>{" "}
                {filteredProducts.length === 1
                  ? "produto encontrado"
                  : "produtos encontrados"}
              </p>
              {categoriesQuery.isError && (
                <p role="status" className="text-xs text-amber-700">
                  As categorias não puderam ser carregadas; o filtro por
                  categoria está indisponível.
                </p>
              )}

              <div className="flex shrink-0 items-center gap-2 sm:gap-3">
                <button
                  type="button"
                  onClick={() => setFiltersOpen(true)}
                  className="inline-flex h-10 items-center gap-2 rounded-full border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 transition-colors hover:border-indigo-300 lg:hidden"
                >
                  <SlidersHorizontal aria-hidden="true" className="h-4 w-4" />
                  Filtros
                  {activeFilterCount > 0 && (
                    <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-indigo-600 px-1 text-[11px] font-semibold text-white">
                      {activeFilterCount}
                    </span>
                  )}
                </button>

                <label className="flex items-center gap-2 text-sm text-slate-500">
                  <span className="hidden sm:inline">Ordenar:</span>
                  <select
                    aria-label="Ordenar produtos"
                    value={sortOrder}
                    onChange={(event) =>
                      setSortOrder(event.target.value as SortOrder)
                    }
                    className="h-10 max-w-40 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-indigo-400 sm:max-w-none sm:px-4"
                  >
                    <option value="best-selling">Mais relevantes</option>
                    <option value="top-rated">Melhores avaliações</option>
                    <option value="price-asc">Menor preço</option>
                    <option value="price-desc">Maior preço</option>
                    <option value="newest">Mais recentes</option>
                  </select>
                </label>
              </div>
            </div>

            {activeChips.length > 0 && (
              <div className="mt-3 flex min-w-0 items-center gap-2 lg:hidden">
                <div className="scrollBarStyles flex min-w-0 flex-1 gap-2 overflow-x-auto py-1">
                  {activeChips.map(({ key, label, onRemove }) => (
                    <ActiveFilterChip
                      key={key}
                      label={label}
                      onRemove={onRemove}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="shrink-0 text-xs font-medium text-indigo-600 underline underline-offset-2"
                >
                  Limpar tudo
                </button>
              </div>
            )}

            <div className="mt-4">
              {productsError ? (
                <p
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 p-8 text-center text-sm text-rose-700"
                >
                  Não foi possível carregar o catálogo. Tente novamente mais
                  tarde.
                </p>
              ) : filteredProducts.length === 0 ? (
                <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-10 text-center sm:p-12">
                  <Box
                    aria-hidden="true"
                    className="mx-auto h-9 w-9 text-slate-400"
                  />
                  <p className="text-sm font-semibold text-slate-700">
                    Nenhum produto encontrado
                  </p>
                  <p className="text-xs text-slate-500">
                    Ajuste a busca ou os filtros e tente novamente.
                  </p>
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={clearFilters}
                      className="mt-2 text-sm font-semibold text-indigo-600 hover:text-indigo-800"
                    >
                      Limpar filtros
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
                  {pageProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      onBuy={onSelectProduct}
                    />
                  ))}
                </div>
              )}
            </div>

            {pageCount > 1 && (
              <nav
                aria-label="Paginação de produtos"
                className="mt-8 flex flex-wrap items-center justify-center gap-2"
              >
                <button
                  type="button"
                  aria-label="Página anterior"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                  className="inline-flex h-10 items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-600 transition-colors hover:border-indigo-300 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <ChevronLeft aria-hidden="true" className="h-4 w-4" />
                  <span className="hidden sm:inline">Anterior</span>
                </button>

                {visiblePages.map((page, index) => {
                  const previousPage = visiblePages[index - 1];

                  return (
                    <React.Fragment key={page}>
                      {previousPage && page - previousPage > 1 && (
                        <span
                          aria-hidden="true"
                          className="px-1 text-sm text-slate-400"
                        >
                          ...
                        </span>
                      )}
                      <button
                        type="button"
                        aria-label={`Página ${page}`}
                        aria-current={currentPage === page ? "page" : undefined}
                        onClick={() => setCurrentPage(page)}
                        className={`h-10 min-w-10 rounded-lg border px-3 text-sm font-medium transition-colors ${
                          currentPage === page
                            ? "border-indigo-600 bg-indigo-600 text-white"
                            : "border-slate-200 bg-white text-slate-700 hover:border-indigo-300"
                        }`}
                      >
                        {page}
                      </button>
                    </React.Fragment>
                  );
                })}

                <button
                  type="button"
                  aria-label="Próxima página"
                  disabled={currentPage === pageCount}
                  onClick={() =>
                    setCurrentPage(Math.min(pageCount, currentPage + 1))
                  }
                  className="inline-flex h-10 items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-600 transition-colors hover:border-indigo-300 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span className="hidden sm:inline">Próxima</span>
                  <ChevronRight aria-hidden="true" className="h-4 w-4" />
                </button>
              </nav>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

function ActiveFilterChip({
  label,
  onRemove,
}: {
  label: string;
  onRemove: () => void;
}) {
  return (
    <span className="inline-flex max-w-full shrink-0 items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs text-indigo-700">
      <span className="max-w-40 truncate">{label}</span>
      <button
        type="button"
        aria-label={`Remover filtro ${label}`}
        onClick={onRemove}
        className="inline-flex h-4 w-4 items-center justify-center rounded-full hover:bg-indigo-100"
      >
        <X aria-hidden="true" className="h-3 w-3" />
      </button>
    </span>
  );
}
