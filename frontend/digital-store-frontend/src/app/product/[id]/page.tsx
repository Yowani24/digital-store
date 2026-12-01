import { Suspense } from "react";
import { ProductDetail } from "@/features/product/components/product-details";

export default function Page() {
  return (
    <Suspense fallback={<ProductDetailSkeleton />}>
      <ProductDetail />
    </Suspense>
  );
}

function ProductDetailSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Carregando produto"
      className="mx-auto w-full max-w-7xl space-y-8 px-4 py-6 sm:px-6 sm:py-8 lg:px-7"
    >
      <div
        aria-hidden="true"
        className="h-5 w-72 animate-pulse rounded bg-slate-200"
      />
      <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
        <div className="h-[340px] animate-pulse rounded-2xl bg-slate-200 sm:h-[440px]" />
        <div className="space-y-6 py-1">
          <div className="flex gap-2">
            <div className="h-7 w-24 animate-pulse rounded-full bg-slate-200" />
            <div className="h-7 w-28 animate-pulse rounded-full bg-slate-200" />
          </div>
          <div className="h-10 w-3/4 animate-pulse rounded-lg bg-slate-200" />
          <div className="space-y-2">
            <div className="h-4 w-full animate-pulse rounded bg-slate-200" />
            <div className="h-4 w-5/6 animate-pulse rounded bg-slate-200" />
          </div>
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
            <div className="h-8 w-36 animate-pulse rounded bg-slate-200" />
            <div className="h-12 w-full animate-pulse rounded-xl bg-slate-200" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="h-16 animate-pulse rounded-xl bg-white" />
            <div className="h-16 animate-pulse rounded-xl bg-white" />
          </div>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="h-52 animate-pulse rounded-2xl bg-white lg:col-span-2" />
        <div className="h-52 animate-pulse rounded-2xl bg-white" />
      </div>
    </div>
  );
}
