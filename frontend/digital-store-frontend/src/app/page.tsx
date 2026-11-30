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
    <>
      <Suspense fallback={<p>Carregando produtos…</p>}>
        <Products />
      </Suspense>
    </>
  );
}
