import { Suspense } from "react";
import { dehydrate, HydrationBoundary, noop } from "@tanstack/react-query";
import { makeQueryClient } from "@/lib/query/query-client";
import { fetchProducts } from "@/features/product/queries";
import ProductList from "@/features/product/components/product-list";

async function Products() {
  const queryClient = makeQueryClient();
  await queryClient.query(fetchProducts()).catch(noop);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <ProductList />
    </HydrationBoundary>
  );
}

export default function Home() {
  return (
    <Suspense fallback={<ProductsLoading />}>
      <Products />
    </Suspense>
  );
}

function ProductsLoading() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Carregando catálogo"
      className="bg-slate-50"
    >
      <span className="sr-only">Carregando produtos...</span>

      <section
        aria-hidden="true"
        className="bg-linear-to-r from-indigo-100 via-sky-50 to-cyan-50 px-4 pb-14 pt-14 text-center sm:px-6 sm:pb-16 sm:pt-16 lg:pb-18 lg:pt-20"
      >
        <div className="mx-auto max-w-3xl animate-pulse space-y-3">
          <div className="mx-auto h-10 w-11/12 rounded-lg bg-white/70 sm:h-14" />
          <div className="mx-auto h-10 w-2/3 rounded-lg bg-white/70 sm:h-14" />
          <div className="mx-auto mt-5 h-4 w-4/5 max-w-2xl rounded bg-indigo-200/70" />
          <div className="mx-auto h-4 w-3/5 max-w-xl rounded bg-indigo-200/70" />
          <div className="flex flex-col items-center gap-3 pt-3 sm:flex-row sm:justify-center sm:gap-4">
            <div className="h-12 w-full max-w-xs rounded-full bg-indigo-200/80 sm:h-14 sm:w-48" />
            <div className="h-12 w-full max-w-xs rounded-full border border-slate-200 bg-white/70 sm:h-14 sm:w-36" />
          </div>
        </div>
      </section>

      <section aria-hidden="true" className="px-5 pb-14 pt-9 sm:pl-7 sm:pr-0">
        <div className="mx-auto max-w-7xl">
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap gap-3">
              {[0, 1, 2, 3].map((item) => (
                <div
                  key={item}
                  className={`h-10 animate-pulse rounded-full ${
                    item === 0
                      ? "w-24 bg-indigo-100"
                      : "w-28 border border-slate-200 bg-white"
                  }`}
                />
              ))}
            </div>
            <div className="ml-auto flex items-center gap-5">
              <div className="h-10 w-10 animate-pulse rounded-full bg-white" />
              <div className="h-10 w-40 animate-pulse rounded border border-slate-200 bg-white" />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
            {[0, 1, 2].map((item) => (
              <article
                key={item}
                className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
              >
                <div className="relative flex h-56 animate-pulse items-center justify-center bg-slate-100">
                  <div className="absolute left-4 top-4 h-7 w-20 rounded-full bg-white/80" />
                  <div className="h-18 w-18 rounded-2xl bg-white/80" />
                </div>
                <div className="flex min-h-56 flex-col px-6 py-5">
                  <div className="h-3 w-24 animate-pulse rounded bg-slate-100" />
                  <div className="mt-2 h-6 w-3/4 animate-pulse rounded bg-slate-200" />
                  <div className="mt-4 h-4 w-full animate-pulse rounded bg-slate-100" />
                  <div className="mt-2 h-4 w-5/6 animate-pulse rounded bg-slate-100" />
                  <div className="mt-auto flex justify-between pt-4">
                    <div className="h-6 w-24 animate-pulse rounded bg-slate-200" />
                    <div className="h-4 w-14 animate-pulse rounded bg-slate-100" />
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
