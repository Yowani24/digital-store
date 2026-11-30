"use client";

import React, { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Box, Search } from "lucide-react";
import { fetchProducts } from "../queries";
import { ProductCard } from "./product-card";
import { ProductInterface } from "@/service/product/product-interface";
import { CustomModal } from "@/components/ui/custom-modal";
import { CreateProductForm } from "./product-form";

export interface ProductListProps {
  onSelectProduct?: (product: ProductInterface) => void;
}

export default function ProductList({ onSelectProduct }: ProductListProps) {
  const { data: products = [] } = useQuery(fetchProducts());
  const [openModal, setOpenModal] = useState(false);

  const [searchQuery, setSearchQuery] = useState<string>("");

  const filteredProducts = useMemo(() => {
    return (products as ProductInterface[]).filter((item) => {
      if (!item.active) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
      );
    });
  }, [products, searchQuery]);

  return (
    <main className="flex-1 w-full px-4 sm:px-6 space-y-10 text-slate-100">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-3xl"
        style={{
          background:
            "radial-gradient(circle at 20% 10%, rgba(99, 102, 241, 0.22), transparent 45%), radial-gradient(circle at 80% 20%, rgba(34, 211, 238, 0.16), transparent 45%), radial-gradient(circle at 50% 85%, rgba(168, 85, 247, 0.16), transparent 50%)",
        }}
      />
      <CustomModal
        open={openModal}
        onClose={() => setOpenModal(false)}
        title="Novo produto"
        description="Preencha os dados do produto digital."
        size="lg"
      >
        <CreateProductForm
          invalidateQueryKey={["products"]}
          onSuccess={() => setOpenModal(false)}
        />
      </CustomModal>

      <section className="flex flex-col items-center justify-between gap-6 pt-4">
        {/* Search & Status Filter */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full lg:w-auto">
          <div className="relative flex-1 sm:w-96">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar produto..."
              className="w-full h-10 pl-10 pr-3.5 rounded-lg bg-white/45 border border-white/10 text-sm text-slate-500 placeholder:text-slate-500 focus:outline-none focus:border-indigo-400 transition-all"
            />
          </div>
        </div>

        <div className="space-y-2 max-w-2xl">
          <h1
            className="text-3xl text-center sm:text-3xl font-extrabold tracking-tight leading-tight text-transparent bg-clip-text"
            style={{
              backgroundImage:
                "linear-gradient(90deg, #818cf8 0%, #c084fc 50%, #67e8f9 100%)",
            }}
          >
            Produtos digitais para acelerar seus resultados
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setOpenModal(true)}
          className="bg-[#706ee6] hover:bg-[#5553da] transition-all px-2 py-1 rounded-md cursor-pointer"
        >
          Novo produto
        </button>
      </section>
      {/* Product Grid or Empty State */}
      {filteredProducts.length === 0 ? (
        <div className="rounded-2xl border border-white/20 bg-white/15 p-12 text-center space-y-2">
          <Box className="w-9 h-9 text-slate-500 mx-auto" />
          <p className="text-sm font-semibold text-slate-400">
            Nenhum produto encontrado
          </p>
          <p className="text-xs text-slate-500">
            Tente ajustar os termos da sua busca ou alternar o filtro de status.
          </p>
        </div>
      ) : (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 p-2">
          {filteredProducts.map((product, index) => (
            <ProductCard
              key={product.id}
              product={product}
              variantIndex={index}
              onBuy={onSelectProduct}
            />
          ))}
        </section>
      )}
    </main>
  );
}
