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
        className="bg-linear-to-r from-indigo-100 via-sky-50 to-cyan-50 px-4 py-10 text-center sm:px-6 sm:py-11"
      >
        <div className="mx-auto max-w-3xl animate-pulse space-y-3">
          <div className="mx-auto h-8 w-11/12 rounded-lg bg-white/70 sm:h-9" />
          <div className="mx-auto h-4 w-4/5 max-w-2xl rounded bg-indigo-200/70" />
        </div>
      </section>

      <section
        aria-hidden="true"
        className="bg-slate-50 px-4 py-5 sm:px-6 sm:py-7"
      >
        <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[230px_minmax(0,1fr)] lg:gap-7">
          <aside className="hidden space-y-4 lg:block">
            {[0, 1, 2, 3, 4].map((item) => (
              <div
                key={item}
                className={`animate-pulse rounded-xl border border-slate-200 bg-white p-4 ${
                  item === 0 ? "h-28" : "h-40"
                }`}
              >
                <div className="h-4 w-24 rounded bg-slate-100" />
                <div className="mt-4 space-y-3">
                  <div className="h-3 w-4/5 rounded bg-slate-100" />
                  <div className="h-3 w-3/5 rounded bg-slate-100" />
                  <div className="h-3 w-2/3 rounded bg-slate-100" />
                </div>
              </div>
            ))}
          </aside>

          <div className="min-w-0">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="h-5 w-36 animate-pulse rounded bg-slate-200" />
              <div className="flex gap-2">
                <div className="h-10 w-24 animate-pulse rounded-full bg-white lg:hidden" />
                <div className="h-10 w-36 animate-pulse rounded-lg border border-slate-200 bg-white" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
              {[0, 1, 2, 3, 4, 5].map((item) => (
                <article
                  key={item}
                  className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
                >
                  <div className="aspect-square animate-pulse bg-slate-100" />
                  <div className="flex min-h-40 flex-col p-4">
                    <div className="h-3 w-20 animate-pulse rounded bg-slate-100" />
                    <div className="mt-2 h-5 w-3/4 animate-pulse rounded bg-slate-200" />
                    <div className="mt-3 h-4 w-full animate-pulse rounded bg-slate-100" />
                    <div className="mt-2 h-4 w-2/3 animate-pulse rounded bg-slate-100" />
                    <div className="mt-auto pt-5">
                      <div className="h-5 w-20 animate-pulse rounded bg-slate-200" />
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
