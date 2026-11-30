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
      className="mx-auto w-full max-w-5xl space-y-6 px-4 py-8 sm:px-6 sm:py-12"
    >
      <div className="h-9 w-48 animate-pulse rounded-xl bg-white/5" />
      <div className="grid animate-pulse grid-cols-1 overflow-hidden rounded-xl border border-white/10 bg-white/5 lg:grid-cols-12">
        <div className="min-h-60 bg-white/5 sm:min-h-72 lg:col-span-5" />
        <div className="space-y-4 p-6 sm:p-8 lg:col-span-7">
          <div className="h-6 w-24 rounded-full bg-white/10" />
          <div className="h-8 w-3/4 rounded-lg bg-white/10" />
          <div className="h-4 w-full rounded bg-white/10" />
          <div className="h-4 w-5/6 rounded bg-white/10" />
          <div className="h-11 w-40 rounded-xl bg-white/10" />
        </div>
      </div>
    </div>
  );
}
