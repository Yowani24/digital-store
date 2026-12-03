"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  getPublicStore,
  getPublicStoreProducts,
} from "@/service/store/store-service";
import { ProductCard } from "@/features/product/components/product-card";
import { HttpError } from "@/lib/http";

export function PublicStorePage({ slug }: { slug: string }) {
  const storeQuery = useQuery({
    queryKey: ["public-store", slug],
    queryFn: () => getPublicStore(slug),
  });
  const productsQuery = useQuery({
    queryKey: ["public-store-products", slug],
    queryFn: () => getPublicStoreProducts(slug),
  });

  if (storeQuery.isPending) {
    return (
      <p
        role="status"
        className="mx-auto max-w-6xl px-4 py-12 text-sm text-slate-500"
      >
        Carregando loja...
      </p>
    );
  }

  if (storeQuery.isError) {
    const message =
      storeQuery.error instanceof HttpError && storeQuery.error.status === 404
        ? "Esta loja não está disponível."
        : "Não foi possível carregar esta loja.";
    return (
      <section className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-slate-900">{message}</h1>
        <Link
          href="/"
          className="mt-4 inline-block text-sm font-medium text-indigo-600"
        >
          Voltar ao catálogo
        </Link>
      </section>
    );
  }

  const store = storeQuery.data;

  return (
    <div className="min-h-full bg-slate-50">
      {/* <section className="bg-linear-to-r from-indigo-100 via-sky-50 to-cyan-50 px-4 py-12 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <Link href="/" className="text-sm font-medium text-indigo-700 hover:text-indigo-900">← Catálogo</Link>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">{store.name}</h1>
          {store.description && <p className="mt-3 max-w-3xl text-base leading-7 text-slate-600">{store.description}</p>}
        </div>
      </section> */}
      <section className="relative bg-linear-to-r from-indigo-100 via-sky-50 to-cyan-50 px-4 py-12 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <Link
            href="/"
            className="text-sm font-medium text-indigo-700 hover:text-indigo-900"
          >
            ← Catálogo
          </Link>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            {store.name}
          </h1>
          {store.description && (
            <p className="mt-3 max-w-3xl text-base leading-7 text-slate-600">
              {store.description}
            </p>
          )}
        </div>

        {/* Bottom fade into page background */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-b from-transparent to-slate-50"
        />
      </section>
      <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <h2 className="mb-5 text-xl font-bold text-slate-900">
          Produtos da loja
        </h2>
        {productsQuery.isError ? (
          <p
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
          >
            Não foi possível carregar os produtos desta loja.
          </p>
        ) : productsQuery.isPending ? (
          <p role="status" className="text-sm text-slate-500">
            Carregando produtos...
          </p>
        ) : productsQuery.data.length === 0 ? (
          <p className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            Esta loja ainda não publicou produtos.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
            {productsQuery.data.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
