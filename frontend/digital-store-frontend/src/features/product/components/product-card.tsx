"use client";

import React from "react";
import { Box } from "lucide-react";
import { ProductInterface } from "@/service/product/product-interface";
import Link from "next/link";

export interface ProductCardProps {
  product: ProductInterface;
  variantIndex?: number;
  onBuy?: (product: ProductInterface) => void;
  className?: string;
}

const BANNER_GRADIENTS = [
  "from-indigo-100 via-violet-100 to-fuchsia-100",
  "from-sky-100 via-indigo-100 to-cyan-100",
  "from-emerald-100 via-teal-100 to-cyan-100",
] as const;

const ICON_ACCENTS = [
  "text-indigo-600 group-hover:text-violet-600",
  "text-sky-600 group-hover:text-indigo-600",
  "text-emerald-600 group-hover:text-teal-600",
] as const;

const formatBRL = (cents: number): string =>
  new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(cents / 100);

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  variantIndex = 0,
  className = "",
}) => {
  const idx = variantIndex % BANNER_GRADIENTS.length;
  const gradient = BANNER_GRADIENTS[idx];
  const iconAccent = ICON_ACCENTS[idx];

  const totalSoldOrders =
    product.orders?.reduce(
      (total, order) => total + (order.status === "PAID" ? 1 : 0),
      0,
    ) ?? 0;

  return (
    <Link href={`/product/${product.id}`}>
      <article
        className={`group relative rounded-2xl p-px bg-linear-to-br from-indigo-200/80 via-slate-200 to-cyan-200/80 hover:from-indigo-400 hover:via-violet-400 hover:to-cyan-400 transition-all duration-300 shadow-sm hover:shadow-xl hover:shadow-indigo-500/10 hover:-translate-y-0.5 ${className}`}
      >
        <div className="h-full rounded-[15px] bg-white flex flex-col overflow-hidden">
          {/* Gradient Artwork Header */}
          <div
            className={`relative h-44 bg-linear-to-br ${gradient} flex items-center justify-center overflow-hidden border-b border-slate-100`}
          >
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-[radial-gradient(#4f46e5_1px,transparent_1px)] bg-size-[16px_16px] opacity-10"
            />

            <div className="relative w-16 h-16 rounded-2xl bg-white/90 border border-white shadow-md flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
              <Box className={`w-8 h-8 transition-colors ${iconAccent}`} />
            </div>

            <div className="absolute top-3 px-3 w-full flex items-start justify-between">
              <span
                className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border backdrop-blur-xs ${
                  product.active
                    ? "bg-emerald-50/90 text-emerald-700 border-emerald-200"
                    : "bg-slate-100/90 text-slate-600 border-slate-200"
                }`}
              >
                {product.active ? "disponível" : "esgotado"}
              </span>
            </div>
          </div>

          {/* Card Body */}
          <div className="p-4 flex-1 flex flex-col justify-between gap-5">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200/70">
                  {totalSoldOrders}{" "}
                  {totalSoldOrders === 1 ? "vendido" : "vendidos"}
                </span>
              </div>

              <div className="space-y-1">
                <h2 className="text-lg font-bold text-slate-900 group-hover:text-indigo-600 transition-colors line-clamp-1">
                  {product.name}
                </h2>
                <p className="text-sm text-slate-500 line-clamp-2 leading-relaxed truncate">
                  {product.description}
                </p>
              </div>
            </div>

            {/* Price & CTA */}
            <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
              <div>
                <span className="block text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                  Investimento
                </span>
                <span className="text-xl font-extrabold bg-linear-to-r from-slate-900 via-indigo-950 to-slate-800 bg-clip-text text-transparent">
                  {formatBRL(product.priceCents)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </article>
    </Link>
  );
};
