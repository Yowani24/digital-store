"use client";

import React, { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Box, Plus } from "lucide-react";
import { parseAsString, useQueryState } from "nuqs";
import { fetchProducts } from "../queries";
import { ProductCard } from "./product-card";
import { ProductInterface } from "@/service/product/product-interface";
import { CustomModal } from "@/components/ui/custom-modal";
import { CreateProductForm } from "./product-form";
import {
  getPaidSalesCount,
  getProductCategory,
} from "../product-presentation";

const CATEGORY_FILTERS = [
  "Todos",
  "E-books",
  "Templates",
  "Cursos",
] as const;
type CategoryFilter = (typeof CATEGORY_FILTERS)[number];
type SortOrder = "price-asc" | "price-desc" | "best-selling";

export interface ProductListProps {
  onSelectProduct?: (product: ProductInterface) => void;
}

export default function ProductList({ onSelectProduct }: ProductListProps) {
  const { data: products = [] } = useQuery(fetchProducts());
  const [openModal, setOpenModal] = useState(false);
  const [searchQuery] = useQueryState("q", parseAsString.withDefault(""));
  const [category, setCategory] = useState<CategoryFilter>("Todos");
  const [sortOrder, setSortOrder] = useState<SortOrder>("price-asc");

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return products
      .filter((product) => {
        if (!product.active) return false;
        if (category !== "Todos" && getProductCategory(product) !== category) {
          return false;
        }
        if (!query) return true;
        return (
          product.name.toLowerCase().includes(query) ||
          product.description.toLowerCase().includes(query)
        );
      })
      .sort((a, b) => {
        if (sortOrder === "price-desc") return b.priceCents - a.priceCents;
        if (sortOrder === "best-selling") {
          return getPaidSalesCount(b) - getPaidSalesCount(a);
        }
        return a.priceCents - b.priceCents;
      });
  }, [category, products, searchQuery, sortOrder]);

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

      <section className="bg-linear-to-r from-indigo-100 via-sky-50 to-cyan-50 px-4 pb-14 pt-14 text-center sm:px-6 sm:pb-16 sm:pt-16 lg:pb-18 lg:pt-20">
        <div className="mx-auto max-w-3xl">
          <h1 className="mx-auto max-w-3xl text-3xl font-extrabold leading-[1.08] tracking-tight text-[#272357] sm:text-4xl lg:text-[56px] lg:leading-[1.05]">
            Produtos digitais para acelerar seus resultados
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-slate-600 sm:mt-2 sm:text-base">
            E-books, templates e ferramentas prontas para usar. Download
            imediato e garantia de satisfação.
          </p>
          <div className="mt-6 flex flex-col items-center gap-3 sm:flex-row sm:justify-center sm:gap-4">
            <a
              href="#explorar"
              className="inline-flex h-12 w-full max-w-xs items-center justify-center rounded-full bg-indigo-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 sm:h-14 sm:w-auto sm:px-7 sm:text-base"
            >
              Explorar Catálogo
            </a>
            <a
              href="#explorar"
              className="inline-flex h-12 w-full max-w-xs items-center justify-center rounded-full border border-slate-300 bg-white px-6 text-sm font-medium text-slate-700 transition-colors hover:border-indigo-300 hover:text-indigo-600 sm:h-14 sm:w-auto sm:px-7 sm:text-base"
            >
              Ver Ofertas
            </a>
          </div>
        </div>
      </section>

      <section
        id="explorar"
        className="bg-slate-50 px-5 pb-14 pt-9 sm:pl-7 sm:pr-0"
      >
        <div className="mx-auto max-w-7xl">
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <div
              aria-label="Filtrar por categoria"
              className="flex flex-wrap gap-2 sm:gap-3"
              role="group"
            >
              {CATEGORY_FILTERS.map((filter) => (
                <button
                  key={filter}
                  type="button"
                  aria-pressed={category === filter}
                  onClick={() => setCategory(filter)}
                  className={`h-10 rounded-full px-4 text-sm font-medium transition-colors sm:px-5 ${
                    category === filter
                      ? "bg-indigo-600 text-white"
                      : "border border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:text-indigo-600"
                  }`}
                >
                  {filter}
                </button>
              ))}
            </div>

            <div className="ml-auto flex items-center gap-5">
              <button
                type="button"
                aria-label="Novo produto"
                title="Novo produto"
                onClick={() => setOpenModal(true)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full text-indigo-600 hover:bg-indigo-50 hover:text-indigo-800"
              >
                <Plus aria-hidden="true" className="h-5 w-5" />
              </button>
              <label className="flex items-center gap-2 text-sm text-slate-500">
                Ordenar por:
                <select
                  aria-label="Ordenar produtos"
                  value={sortOrder}
                  onChange={(event) =>
                    setSortOrder(event.target.value as SortOrder)
                  }
                  className="h-10 rounded border border-slate-200 bg-white px-4 text-sm text-slate-700 outline-none focus:border-indigo-400"
                >
                  <option value="price-asc">Menor preço</option>
                  <option value="price-desc">Maior preço</option>
                  <option value="best-selling">Mais vendidos</option>
                </select>
              </label>
            </div>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-12 text-center">
              <Box className="mx-auto h-9 w-9 text-slate-400" />
              <p className="text-sm font-semibold text-slate-700">
                Nenhum produto encontrado
              </p>
              <p className="text-xs text-slate-500">
                Ajuste a busca ou escolha outra categoria.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onBuy={onSelectProduct}
                />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
