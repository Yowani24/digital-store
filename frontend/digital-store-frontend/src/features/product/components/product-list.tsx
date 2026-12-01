"use client";

import React, { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Box,
  ChevronLeft,
  ChevronRight,
  Plus,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { parseAsString, useQueryState } from "nuqs";
import { CustomModal } from "@/components/ui/custom-modal";
import { formatBRL } from "@/lib/format";
import type { ProductInterface } from "@/service/product/product-interface";
import { fetchProducts } from "../queries";
import {
  getPaidSalesCount,
  getProductCategory,
  getProductFormat,
  PRODUCT_CATEGORIES,
  type ProductCategory,
} from "../product-presentation";
import { ProductCard } from "./product-card";
import { CreateProductForm } from "./product-form";
import {
  ProductFilterControls,
  type CategoryCount,
  type FormatCount,
} from "./product-filters";

type SortOrder = "best-selling" | "price-asc" | "price-desc" | "newest";
type PriceRange = [number, number];

const PAGE_SIZE = 6;

export interface ProductListProps {
  onSelectProduct?: (product: ProductInterface) => void;
}

export default function ProductList({ onSelectProduct }: ProductListProps) {
  const { data: products = [] } = useQuery(fetchProducts());
  const [openModal, setOpenModal] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useQueryState(
    "q",
    parseAsString.withDefault(""),
  );
  const [selectedCategories, setSelectedCategories] = useState<
    ProductCategory[]
  >([]);
  const [selectedFormats, setSelectedFormats] = useState<string[]>([]);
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
        product.description.toLowerCase().includes(query)
      );
    });
  }, [products, searchQuery]);

  const categoryCounts = useMemo<CategoryCount[]>(
    () =>
      PRODUCT_CATEGORIES.map((category) => ({
        category,
        count: searchFilteredProducts.filter(
          (product) => getProductCategory(product) === category,
        ).length,
      })),
    [searchFilteredProducts],
  );

  const formatCounts = useMemo<FormatCount[]>(() => {
    const counts = new Map<string, number>();

    searchFilteredProducts.forEach((product) => {
      const format = getProductFormat(product.filePath);
      if (!format) return;
      counts.set(format, (counts.get(format) ?? 0) + 1);
    });

    return Array.from(counts, ([format, count]) => ({ format, count })).sort(
      (a, b) => a.format.localeCompare(b.format, "pt-BR"),
    );
  }, [searchFilteredProducts]);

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
        if (selectedFormats.length > 0) {
          const format = getProductFormat(product.filePath);
          if (!format || !selectedFormats.includes(format)) return false;
        }
        return true;
      })
      .sort((a, b) => {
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
  }, [
    priceRange,
    searchFilteredProducts,
    selectedCategories,
    selectedFormats,
    sortOrder,
  ]);

  const pageFilterKey = JSON.stringify([
    searchQuery,
    selectedCategories,
    selectedFormats,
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
    selectedCategories.length +
    selectedFormats.length +
    (hasPriceFilter ? 1 : 0);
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
    ...selectedFormats.map((format) => ({
      key: `format-${format}`,
      label: format,
      onRemove: () =>
        setSelectedFormats((current) =>
          current.filter((value) => value !== format),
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
    setSelectedFormats([]);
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

  const toggleFormat = (format: string) => {
    setSelectedFormats((current) =>
      current.includes(format)
        ? current.filter((value) => value !== format)
        : [...current, format],
    );
  };

  const filterControls = (
    presentation: "sidebar" | "sheet",
  ) => (
    <ProductFilterControls
      presentation={presentation}
      categoryCounts={categoryCounts}
      selectedCategories={selectedCategories}
      onToggleCategory={toggleCategory}
      priceBounds={priceBounds}
      priceRange={priceRange}
      onPriceRangeChange={setPriceRangeState}
      formatCounts={formatCounts}
      selectedFormats={selectedFormats}
      onToggleFormat={toggleFormat}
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
        open={openModal}
        onClose={() => setOpenModal(false)}
        title="Novo produto"
        description="Adicione os detalhes para publicar um novo item na loja."
        size="lg"
      >
        <CreateProductForm
          invalidateQueryKey={["products"]}
          onCancel={() => setOpenModal(false)}
          onSuccess={() => setOpenModal(false)}
        />
      </CustomModal>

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

      <section className="bg-linear-to-r from-indigo-100 via-sky-50 to-cyan-50 px-4 py-10 text-center sm:px-6 sm:py-11">
        <div className="mx-auto max-w-3xl">
          <h1 className="mx-auto max-w-3xl text-2xl font-extrabold leading-tight tracking-tight text-[#272357] sm:text-3xl">
            Produtos digitais para acelerar seus resultados
          </h1>
          <p className="mx-auto mt-2 max-w-2xl text-sm leading-6 text-slate-600 sm:text-base">
            E-books, templates e ferramentas prontas para usar. Download
            imediato.
          </p>
        </div>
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
                    <option value="price-asc">Menor preço</option>
                    <option value="price-desc">Maior preço</option>
                    <option value="newest">Mais recentes</option>
                  </select>
                </label>

                <button
                  type="button"
                  aria-label="Novo produto"
                  title="Novo produto"
                  onClick={() => setOpenModal(true)}
                  className="hidden h-10 w-10 items-center justify-center rounded-full text-indigo-600 transition-colors hover:bg-indigo-50 hover:text-indigo-800 sm:inline-flex"
                >
                  <Plus aria-hidden="true" className="h-5 w-5" />
                </button>
              </div>
            </div>

            {activeChips.length > 0 && (
              <div className="mt-3 flex min-w-0 items-center gap-2 lg:hidden">
                <div className="flex min-w-0 flex-1 gap-2 overflow-x-auto py-1">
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
              {filteredProducts.length === 0 ? (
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
                  onClick={() => setCurrentPage(Math.min(pageCount, currentPage + 1))}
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
