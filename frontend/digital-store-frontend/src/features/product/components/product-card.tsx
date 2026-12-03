"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  BookOpen,
  CreditCard,
  Download,
  Layers,
  MapPin,
  Play,
  ShoppingBag,
  Star,
  Truck,
} from "lucide-react";
import { ProductInterface } from "@/service/product/product-interface";
import { getPaidSalesCount, getProductCategory } from "../product-presentation";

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
  Assets: {
    gradient: "from-amber-200 via-orange-100 to-yellow-100",
    icon: Layers,
    accent: "text-amber-600",
  },
  "Acesso digital": {
    gradient: "from-cyan-200 via-teal-100 to-emerald-100",
    icon: CreditCard,
    accent: "text-cyan-600",
  },
  "Produtos físicos": {
    gradient: "from-orange-200 via-amber-100 to-yellow-50",
    icon: ShoppingBag,
    accent: "text-amber-600",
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
  const { gradient, icon: CategoryIcon, accent } =
    CATEGORY_ARTWORK[category as keyof typeof CATEGORY_ARTWORK] ??
    CATEGORY_ARTWORK["E-books"];
  const totalSoldOrders = getPaidSalesCount(product);
  const isPhysical = product.productType === "PHYSICAL";

  return (
    <Link
      href={`/product/${product.id}`}
      className={`group block overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm transition-all hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md ${className}`}
    >
      <article className="flex h-full flex-col">
        <div
          className={`relative flex aspect-square items-center justify-center bg-linear-to-br ${gradient}`}
        >
          {product.images?.[0] ? (
            <div className="absolute inset-3 sm:inset-5">
              <Image
                src={product.images[0]}
                alt={product.name}
                fill
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                className="rounded-lg object-contain"
              />
            </div>
          ) : (
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white shadow-md transition-transform group-hover:scale-105 sm:h-16 sm:w-16 sm:rounded-2xl">
              <CategoryIcon
                aria-hidden="true"
                className={`h-6 w-6 sm:h-8 sm:w-8 ${accent}`}
              />
            </div>
          )}
          {totalSoldOrders > 0 && (
            <span className="absolute left-3 top-3 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-700 sm:left-4 sm:top-4 sm:px-3 sm:py-1.5 sm:text-xs">
              {totalSoldOrders === 1 ? "1 venda" : `${totalSoldOrders} vendas`}
            </span>
          )}
          {isPhysical && product.stock === 0 && (
            <span className="absolute right-3 top-3 rounded-full bg-slate-900/80 px-2.5 py-1 text-[10px] font-semibold text-white sm:right-4 sm:top-4 sm:px-3 sm:py-1.5 sm:text-xs">
              Esgotado
            </span>
          )}
        </div>

        <div className="flex min-h-36 flex-1 flex-col p-3 sm:min-h-40 sm:px-4 sm:py-4 lg:px-5">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400 sm:text-xs">
            {category}
          </p>
          <h2 className="mt-1 line-clamp-2 min-h-10 text-sm font-bold text-slate-900 transition-colors group-hover:text-indigo-600 sm:mt-1.5 sm:text-base lg:text-lg">
            {product.name}
          </h2>

          <div className="mt-1 flex items-center gap-1">
            <span aria-hidden="true" className="flex items-center">
              {Array.from({ length: 5 }, (_, index) => (
                <Star
                  key={index}
                  className={`h-3 w-3 sm:h-3.5 sm:w-3.5 ${
                    product.averageRating !== null &&
                    index < Math.round(product.averageRating)
                      ? "fill-amber-400 text-amber-400"
                      : "text-slate-300"
                  }`}
                />
              ))}
            </span>
            <span className="text-[10px] text-slate-500 sm:text-xs">
              {product.averageRating === null
                ? "Sem avaliações"
                : `${product.averageRating.toFixed(1)} (${product.reviewsCount})`}
            </span>
          </div>

          <span className="mt-2 truncate text-xs text-indigo-600">
            {product.store.name}
          </span>

          <div className="mt-2 space-y-1 text-[10px] leading-4 text-slate-500 sm:text-xs">
            {isPhysical ? (
              <>
                <span className="flex items-center gap-1.5">
                  <Truck
                    aria-hidden="true"
                    className="h-3 w-3 shrink-0 text-emerald-600"
                  />
                  {product.shippingAvailable
                    ? product.shippingFeeCents
                      ? `Frete ${formatBRL(product.shippingFeeCents)}`
                      : "Frete grátis"
                    : "Envio indisponível"}
                </span>
                <span className="flex items-center gap-1.5">
                  <MapPin
                    aria-hidden="true"
                    className="h-3 w-3 shrink-0 text-slate-400"
                  />
                  {product.pickupAvailable
                    ? "Retirada disponível"
                    : "Retirada indisponível"}
                </span>
              </>
            ) : (
              <>
                <span className="flex items-center gap-1.5">
                  <Download
                    aria-hidden="true"
                    className="h-3 w-3 shrink-0 text-emerald-600"
                  />
                  Entrega digital grátis
                </span>
                <span className="flex items-center gap-1.5">
                  <MapPin
                    aria-hidden="true"
                    className="h-3 w-3 shrink-0 text-slate-400"
                  />
                  Retirada física indisponível
                </span>
              </>
            )}
          </div>

          <div className="mt-auto flex items-center justify-between pt-2 sm:pt-3">
            <span className="text-base font-extrabold text-slate-900 sm:text-lg lg:text-xl">
              {formatBRL(product.priceCents)}
            </span>
          </div>
        </div>
      </article>
    </Link>
  );
};
