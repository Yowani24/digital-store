"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Clock3,
  CreditCard,
  Download,
  Heart,
  Info,
  LayoutDashboard,
  PackageOpen,
  Plus,
  Settings,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { CustomModal } from "@/components/ui/custom-modal";
import { CreateProductForm } from "@/features/product/components/product-form";
import type { OrderStatus } from "@/service/order/order-interface";

type OrderFilter = "ALL" | OrderStatus;

const filters: { value: OrderFilter; label: string; count: number }[] = [
  { value: "ALL", label: "Todos", count: 0 },
  { value: "PENDING", label: "Aguardando pagamento", count: 0 },
  { value: "PAID", label: "Pagos", count: 0 },
  { value: "CANCELLED", label: "Cancelados", count: 0 },
  { value: "EXPIRED", label: "Expirados", count: 0 },
  { value: "REFUNDED", label: "Reembolsados", count: 0 },
];

const emptyTitles: Record<OrderFilter, string> = {
  ALL: "Você ainda não tem pedidos",
  PENDING: "Nenhum pedido aguardando pagamento",
  PAID: "Nenhum pedido pago",
  CANCELLED: "Nenhum pedido cancelado",
  EXPIRED: "Nenhum pedido expirado",
  REFUNDED: "Nenhum pedido reembolsado",
};

const summaries: {
  label: string;
  count: number;
  icon: LucideIcon;
  color: string;
}[] = [
  {
    label: "Aguardando pagamento",
    count: 0,
    icon: Clock3,
    color: "text-amber-600 bg-amber-50",
  },
  {
    label: "Pagos",
    count: 0,
    icon: CreditCard,
    color: "text-indigo-600 bg-indigo-50",
  },
  {
    label: "Cancelados",
    count: 0,
    icon: XCircle,
    color: "text-rose-600 bg-rose-50",
  },
  {
    label: "Reembolsados",
    count: 0,
    icon: CheckCircle2,
    color: "text-emerald-600 bg-emerald-50",
  },
];

const unavailableSections: { label: string; icon: LucideIcon }[] = [
  { label: "Lista de desejos", icon: Heart },
  { label: "Downloads", icon: Download },
  { label: "Configurações", icon: Settings },
];

export function UserOrdersDashboard() {
  const [activeFilter, setActiveFilter] = useState<OrderFilter>("ALL");
  const [openProductModal, setOpenProductModal] = useState(false);
  const emptyTitle = emptyTitles[activeFilter];

  return (
    <section className="bg-slate-50">
      <CustomModal
        open={openProductModal}
        onClose={() => setOpenProductModal(false)}
        title="Novo produto"
        description="Adicione os detalhes para publicar um novo item na loja."
        size="lg"
      >
        <CreateProductForm
          invalidateQueryKey={["products"]}
          onCancel={() => setOpenProductModal(false)}
          onSuccess={() => setOpenProductModal(false)}
        />
      </CustomModal>

      <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-10">
        <div className="grid gap-6 lg:grid-cols-[248px_minmax(0,1fr)] lg:gap-8">
          <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-sm font-semibold text-indigo-700">
                JP
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900">
                  João da Costa
                </p>
                <p className="truncate text-xs text-slate-500">
                  joao.teste@gmail.com
                </p>
                <p className="mt-1 text-[11px] font-medium text-indigo-600">
                  Conta de demonstração
                </p>
              </div>
            </div>

            <nav
              aria-label="Menu da conta"
              className="mt-4 grid grid-cols-2 gap-1 sm:grid-cols-4 lg:grid-cols-1"
            >
              <div
                aria-disabled="true"
                title="Disponível em breve"
                className="flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm text-slate-400"
              >
                <LayoutDashboard aria-hidden="true" className="h-4 w-4" />
                <span>Visão geral</span>
              </div>
              <Link
                href="/account/orders"
                aria-current="page"
                className="flex min-h-10 items-center gap-2 rounded-lg bg-indigo-50 px-3 text-sm font-medium text-indigo-700"
              >
                <ClipboardList aria-hidden="true" className="h-4 w-4" />
                <span>Meus pedidos</span>
              </Link>
              {unavailableSections.map(({ label, icon: Icon }) => (
                <div
                  key={label}
                  aria-disabled="true"
                  title="Disponível em breve"
                  className="flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm text-slate-400"
                >
                  <Icon aria-hidden="true" className="h-4 w-4" />
                  <span>{label}</span>
                </div>
              ))}
            </nav>

            <div className="mt-4 border-t border-slate-100 pt-4">
              <Link
                href="/"
                className="group flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-indigo-700"
              >
                Continuar comprando
                <ArrowRight
                  aria-hidden="true"
                  className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                />
              </Link>
            </div>
          </aside>

          <main className="min-w-0">
            <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="mb-1 text-sm font-medium text-indigo-600">
                  Sua conta
                </p>
                <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  Meus pedidos
                </h1>
                <p className="mt-1 text-sm text-slate-500">
                  Acompanhe suas compras em um só lugar.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setOpenProductModal(true)}
                  className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-2"
                >
                  <Plus aria-hidden="true" className="h-4 w-4" />
                  Novo produto
                </button>
                {/* <Link
                  href="/"
                  className="hidden items-center gap-1 text-sm font-medium text-indigo-600 transition-colors hover:text-indigo-800 sm:inline-flex"
                >
                  Explorar produtos
                  <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </Link> */}
              </div>
            </header>

            <div
              role="note"
              className="mb-5 flex items-start gap-2.5 rounded-xl border border-indigo-100 bg-indigo-50/70 px-4 py-3 text-sm text-indigo-900"
            >
              <Info
                aria-hidden="true"
                className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600"
              />
              <p>
                Esta é uma prévia da área da conta. O histórico ainda não está
                conectado a um perfil de cliente.
              </p>
            </div>

            <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
              {summaries.map(({ label, count, icon: Icon, color }) => (
                <article
                  key={label}
                  className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="min-h-10 text-xs font-medium leading-5 text-slate-500 sm:text-sm">
                      {label}
                    </p>
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${color}`}
                    >
                      <Icon aria-hidden="true" className="h-4 w-4" />
                    </span>
                  </div>
                  <p className="mt-2 text-2xl font-semibold text-slate-900">
                    {count}
                  </p>
                </article>
              ))}
            </div>

            <div
              role="tablist"
              aria-label="Filtrar pedidos por status"
              className="scrollBarStyles -mx-1 mb-0 flex gap-1 overflow-x-auto border-b border-slate-200 px-1"
            >
              {filters.map(({ value, label, count }) => {
                const isActive = activeFilter === value;

                return (
                  <button
                    key={value}
                    id={`orders-tab-${value.toLowerCase()}`}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-controls="orders-panel"
                    onClick={() => setActiveFilter(value)}
                    className={`shrink-0 border-b-2 px-3 py-3 text-xs font-medium transition-colors sm:px-4 sm:text-sm ${
                      isActive
                        ? "border-indigo-600 text-indigo-700"
                        : "border-transparent text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    {label}{" "}
                    <span className="ml-1 text-slate-400">({count})</span>
                  </button>
                );
              })}
            </div>

            <section
              id="orders-panel"
              role="tabpanel"
              aria-labelledby={`orders-tab-${activeFilter.toLowerCase()}`}
              className="mt-5 flex min-h-72 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-10 text-center sm:min-h-80 sm:px-8"
            >
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                <PackageOpen aria-hidden="true" className="h-7 w-7" />
              </span>
              <h2 className="mt-4 text-lg font-semibold text-slate-900">
                {emptyTitle}
              </h2>
              <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
                Quando o histórico da sua conta estiver conectado, seus pedidos
                aparecerão aqui com o status e os detalhes de cada compra.
              </p>
              <Link
                href="/"
                className="mt-5 inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-2"
              >
                Explorar produtos
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
            </section>
          </main>
        </div>
      </div>
    </section>
  );
}
