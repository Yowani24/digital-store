import type { Metadata } from "next";
import { Suspense } from "react";
import { PublicStorePage } from "@/features/store/components/public-store-page";

export const metadata: Metadata = {
  title: "Loja",
};

async function StoreRoute({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <PublicStorePage slug={slug} />;
}

export default function StorePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<p role="status" className="mx-auto max-w-6xl px-4 py-12 text-sm text-slate-500">Carregando loja...</p>}>
      <StoreRoute params={params} />
    </Suspense>
  );
}
