"use client";

import React from "react";
import { BookOpen, CreditCard, Play, ShoppingBag } from "lucide-react";
import { ProductInterface } from "@/service/product/product-interface";
import Link from "next/link";
import {
  getPaidSalesCount,
  getProductCategory,
} from "../product-presentation";

export interface ProductCardProps {
  product: ProductInterface;
  variantIndex?: number;
  onBuy?: (product: ProductInterface) => void;
  className?: string;
}

const CATEGORY_ARTWORK = {
  "E-books": {
    gradient: "from-violet-200 via-purple-100 to-indigo-100",
    icon: BookOpen,
    accent: "text-indigo-500",
  },
  Templates: {
    gradient: "from-sky-200 via-cyan-100 to-teal-100",
    icon: ShoppingBag,
    accent: "text-cyan-600",
  },
  Cursos: {
    gradient: "from-fuchsia-200 via-pink-100 to-rose-100",
    icon: Play,
    accent: "text-fuchsia-500",
  },
  "Acesso digital": {
    gradient: "from-cyan-200 via-teal-100 to-emerald-100",
    icon: CreditCard,
    accent: "text-cyan-600",
  },
} as const;

const formatBRL = (cents: number): string =>
  new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(cents / 100);

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  className = "",
}) => {
  const category = getProductCategory(product);
  const { gradient, icon: CategoryIcon, accent } = CATEGORY_ARTWORK[category];
  const totalSoldOrders = getPaidSalesCount(product);

  return (
    <Link
      href={`/product/${product.id}`}
      className={`group block overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition-all hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md ${className}`}
    >
      <article
        className="flex h-full flex-col"
      >
        <div
          className={`relative flex h-56 items-center justify-center bg-linear-to-br ${gradient}`}
        >
          <div className="flex h-18 w-18 items-center justify-center rounded-2xl bg-white shadow-md transition-transform group-hover:scale-105">
            <CategoryIcon aria-hidden="true" className={`h-9 w-9 ${accent}`} />
          </div>
          {totalSoldOrders > 0 && (
            <span className="absolute left-4 top-4 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
              {totalSoldOrders === 1 ? "1 venda" : `${totalSoldOrders} vendas`}
            </span>
          )}
        </div>

        <div className="flex min-h-56 flex-1 flex-col px-6 py-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
            {category}
          </p>
          <h2 className="mt-1.5 line-clamp-1 text-lg font-bold text-slate-900 transition-colors group-hover:text-indigo-600">
            {product.name}
          </h2>
          <p className="mt-2 line-clamp-2 min-h-12 text-sm leading-5 text-slate-500">
            {product.description}
          </p>
          <div className="mt-auto flex items-center justify-between pt-4">
            <span className="text-xl font-extrabold text-slate-900">
              {formatBRL(product.priceCents)}
            </span>
          </div>
        </div>
      </article>
    </Link>
  );
};
