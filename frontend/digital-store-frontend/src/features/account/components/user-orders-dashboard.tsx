"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  Check,
  ChevronDown,
  CircleAlert,
  CircleUserRound,
  CreditCard,
  Loader2,
  LucideStore,
  Package,
  Plus,
  Search,
  Settings,
  ShoppingBag,
  Store,
  User,
  Wallet,
  X,
} from "lucide-react";
import { api, HttpError } from "@/lib/http";
import { formatBRL, formatDate } from "@/lib/format";
import { cancelOrder, createCheckout } from "@/service/payment/payment-service";
import {
  getShippingAddress,
  saveShippingAddress,
} from "@/service/user/user-service";
import type {
  OrderInterface,
  OrderStatus,
  ShippingAddress,
} from "@/service/order/order-interface";
import { GoAlertFill } from "react-icons/go";

const ORDER_STATUS: Record<
  OrderStatus,
  { label: string; className: string; dot: string }
> = {
  PENDING: {
    label: "Aguardando pagamento",
    className: "bg-amber-50 text-amber-700 ring-amber-600/15",
    dot: "bg-amber-500",
  },
  PAID: {
    label: "Pago",
    className: "bg-emerald-50 text-emerald-700 ring-emerald-600/15",
    dot: "bg-emerald-500",
  },
  CANCELLED: {
    label: "Cancelado",
    className: "bg-slate-100 text-slate-600 ring-slate-500/10",
    dot: "bg-slate-400",
  },
  EXPIRED: {
    label: "Expirado",
    className: "bg-slate-100 text-slate-600 ring-slate-500/10",
    dot: "bg-slate-400",
  },
  REFUNDED: {
    label: "Reembolsado",
    className: "bg-violet-50 text-violet-700 ring-violet-600/15",
    dot: "bg-violet-500",
  },
};

type StatusFilter = "ALL" | OrderStatus;

const STATUS_TABS: { value: StatusFilter; label: string }[] = [
  { value: "ALL", label: "Todos" },
  { value: "PENDING", label: "A pagar" },
  { value: "PAID", label: "Pagos" },
  { value: "CANCELLED", label: "Cancelados" },
  { value: "EXPIRED", label: "Expirados" },
  { value: "REFUNDED", label: "Reembolsados" },
];

type AccountTab = "orders" | "personal" | "account" | "settings";

const ACCOUNT_TABS: {
  value: AccountTab;
  label: string;
  icon: typeof ShoppingBag;
}[] = [
  { value: "orders", label: "Pedidos", icon: ShoppingBag },
  { value: "personal", label: "Informações pessoais", icon: User },
  { value: "account", label: "Conta", icon: Wallet },
  { value: "settings", label: "Configurações", icon: Settings },
];

const FIELD_AUTOCOMPLETE: Record<keyof ShippingAddress, string> = {
  postalCode: "postal-code",
  street: "address-line1",
  number: "address-line2",
  complement: "address-line2",
  neighborhood: "address-line3",
  city: "address-level2",
  state: "address-level1",
};

export function UserOrdersDashboard() {
  const queryClient = useQueryClient();
  const ordersQuery = useQuery({
    queryKey: ["account-orders"],
    queryFn: () => api.get<OrderInterface[]>("/order"),
  });
  const checkoutMutation = useMutation({
    mutationFn: createCheckout,
    onSuccess: async (checkout) => {
      if (checkout.status === "ready" && checkout.url) {
        window.location.assign(checkout.url);
        return;
      }
      await queryClient.invalidateQueries({ queryKey: ["account-orders"] });
    },
  });
  const cancelMutation = useMutation({
    mutationFn: cancelOrder,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["account-orders"] });
    },
  });

  const [activeTab, setActiveTab] = useState<AccountTab>("orders");
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [query, setQuery] = useState("");

  // const orders = ordersQuery.data ?? [];
  const orders = useMemo(() => ordersQuery.data ?? [], [ordersQuery.data]);

  const counts = useMemo(() => {
    const base: Record<StatusFilter, number> = {
      ALL: orders.length,
      PENDING: 0,
      PAID: 0,
      CANCELLED: 0,
      EXPIRED: 0,
      REFUNDED: 0,
    };
    for (const order of orders) base[order.status] += 1;
    return base;
  }, [orders]);

  const visibleOrders = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((order) => {
      const matchesStatus =
        statusFilter === "ALL" || order.status === statusFilter;
      const matchesQuery =
        q.length === 0 || order.product.name.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [orders, statusFilter, query]);

  const activeAccountTab =
    ACCOUNT_TABS.find((tab) => tab.value === activeTab) ?? ACCOUNT_TABS[0];
  const ActiveAccountIcon = activeAccountTab.icon;

  return (
    <section className="min-h-full bg-slate-50">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        {/* Welcome / header */}
        <header className="mb-6 sm:mb-7">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                <CircleUserRound aria-hidden="true" className="h-4 w-4" />
                Sua conta
              </div>
              <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                Bem-vindo à sua área
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
                Acompanhe seus pedidos e gerencie as ferramentas da sua loja em
                um só lugar.
              </p>
            </div>

            <Link
              href="/seller"
              className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg border border-indigo-200 bg-white px-4 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"
            >
              <LucideStore size={17} />
              Painel do vendedor
            </Link>
          </div>

          {activeTab === "orders" &&
            ordersQuery.isSuccess &&
            orders.length > 0 && (
              <dl className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
                <div className="rounded-lg border border-slate-200 bg-white px-3 py-2.5">
                  <dt className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                    Pedidos
                  </dt>
                  <dd className="mt-0.5 text-lg font-bold tabular-nums text-slate-900">
                    {counts.ALL}
                  </dd>
                </div>
                <div className="rounded-lg border border-amber-200 bg-amber-50/60 px-3 py-2.5">
                  <dt className="text-[11px] font-medium uppercase tracking-wide text-amber-700">
                    A pagar
                  </dt>
                  <dd className="mt-0.5 text-lg font-bold tabular-nums text-amber-800">
                    {counts.PENDING}
                  </dd>
                </div>
                <div className="col-span-2 rounded-lg border border-emerald-200 bg-emerald-50/60 px-3 py-2.5 sm:col-span-1">
                  <dt className="text-[11px] font-medium uppercase tracking-wide text-emerald-700">
                    Pagos
                  </dt>
                  <dd className="mt-0.5 text-lg font-bold tabular-nums text-emerald-800">
                    {counts.PAID}
                  </dd>
                </div>
              </dl>
            )}
        </header>

        {/* Account section navigation — select on mobile, tabs on sm+ */}
        <div className="mb-5">
          {/* Mobile: dropdown selector */}
          <div className="relative sm:hidden">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">
              <ActiveAccountIcon aria-hidden="true" className="h-4 w-4" />
            </span>
            <select
              value={activeTab}
              onChange={(event) =>
                setActiveTab(event.target.value as AccountTab)
              }
              aria-label="Seção da conta"
              className="h-11 w-full appearance-none rounded-lg border border-slate-200 bg-white pl-9 pr-9 text-sm font-semibold text-slate-800 shadow-sm transition focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            >
              {ACCOUNT_TABS.map((tab) => (
                <option key={tab.value} value={tab.value}>
                  {tab.label}
                </option>
              ))}
            </select>
            <ChevronDown
              aria-hidden="true"
              className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            />
          </div>

          {/* sm+: underline tabs */}
          <div
            role="tablist"
            aria-label="Seções da conta"
            className="hidden gap-1 border-b border-slate-200 sm:flex"
          >
            {ACCOUNT_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab.value)}
                  className={`-mb-px inline-flex items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 ${
                    isActive
                      ? "border-indigo-600 text-indigo-700"
                      : "border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800"
                  }`}
                >
                  <Icon aria-hidden="true" className="h-4 w-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {activeTab === "orders" && (
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(17rem,0.8fr)]">
            <section className="min-w-0 overflow-hidden rounded-lg border border-slate-100 bg-white shadow-sm">
              <header className="border-b border-slate-100 px-5 py-5 sm:px-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-lg font-semibold text-slate-900">
                      Meus pedidos
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                      Consulte valores e acompanhe o status das suas compras.
                    </p>
                  </div>

                  {ordersQuery.isSuccess && (
                    <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:justify-end">
                      <span className="shrink-0 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                        {orders.length}{" "}
                        {orders.length === 1 ? "pedido" : "pedidos"}
                      </span>
                      <div className="relative min-w-0 flex-1 sm:w-56 sm:flex-none">
                        <Search
                          aria-hidden="true"
                          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                        />
                        <input
                          type="search"
                          value={query}
                          onChange={(event) => setQuery(event.target.value)}
                          placeholder="Buscar por produto..."
                          aria-label="Buscar pedidos por produto"
                          className="h-8 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-8 text-sm text-slate-800 placeholder:text-slate-400 transition focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                        />
                        {query.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setQuery("")}
                            aria-label="Limpar busca"
                            className="absolute right-2 top-1/2 inline-flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                          >
                            <X aria-hidden="true" className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {ordersQuery.isSuccess && orders.length > 0 && (
                  <div
                    role="tablist"
                    aria-label="Filtrar pedidos por status"
                    className="mt-4 flex flex-wrap items-center gap-1.5 sm:flex-nowrap sm:overflow-x-auto sm:pb-1 sm:scrollbar-none sm:[&::-webkit-scrollbar]:hidden"
                  >
                    {STATUS_TABS.map((tab) => {
                      const isActive = statusFilter === tab.value;
                      const count = counts[tab.value];
                      const isDisabled = tab.value !== "ALL" && count === 0;
                      return (
                        <button
                          key={tab.value}
                          type="button"
                          role="tab"
                          aria-selected={isActive}
                          disabled={isDisabled}
                          onClick={() => setStatusFilter(tab.value)}
                          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 disabled:cursor-not-allowed disabled:opacity-40 ${
                            isActive
                              ? "bg-slate-900 text-white shadow-sm"
                              : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                          }`}
                        >
                          {tab.label}
                          <span
                            className={`inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold ${
                              isActive
                                ? "bg-white/20 text-white"
                                : "bg-white text-slate-500"
                            }`}
                          >
                            {count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </header>

              {ordersQuery.isPending ? (
                <div role="status" className="p-4 sm:p-6">
                  <span className="sr-only">Carregando seus pedidos...</span>
                  <div className="space-y-2">
                    {Array.from({ length: 3 }, (_, index) => (
                      <div
                        key={index}
                        className="flex animate-pulse items-center gap-3 rounded-xl border border-slate-100 p-3"
                      >
                        <div className="h-10 w-10 shrink-0 rounded-lg bg-slate-100" />
                        <div className="flex-1 space-y-1.5">
                          <div className="h-3.5 w-1/2 rounded bg-slate-100" />
                          <div className="h-3 w-1/3 rounded bg-slate-100" />
                        </div>
                        <div className="h-5 w-20 rounded-full bg-slate-100" />
                        <div className="h-5 w-16 rounded bg-slate-100" />
                      </div>
                    ))}
                  </div>
                </div>
              ) : ordersQuery.isError ? (
                <div
                  role="alert"
                  className="m-5 flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 sm:m-6"
                >
                  <CircleAlert
                    aria-hidden="true"
                    className="mt-0.5 h-5 w-5 shrink-0"
                  />
                  <p>
                    {ordersQuery.error instanceof HttpError &&
                    ordersQuery.error.status === 401
                      ? "Sua sessão expirou. Entre novamente para consultar os pedidos."
                      : "Não foi possível carregar seus pedidos."}
                  </p>
                </div>
              ) : orders.length === 0 ? (
                <div className="px-5 py-12 text-center sm:px-8">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                    <ShoppingBag aria-hidden="true" className="h-7 w-7" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-slate-900">
                    Seus pedidos aparecerão aqui
                  </h3>
                  <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
                    Você ainda não fez nenhuma compra. Explore a loja para
                    encontrar algo interessante.
                  </p>
                  <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                    <Link
                      href="/"
                      className="inline-flex h-10 items-center gap-2 rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white transition hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"
                    >
                      Explorar produtos
                      <ArrowRight aria-hidden="true" className="h-4 w-4" />
                    </Link>
                    <Link
                      href="/seller"
                      className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-300"
                    >
                      <Store aria-hidden="true" className="h-4 w-4" />
                      Ser vendedor
                    </Link>
                  </div>
                </div>
              ) : visibleOrders.length === 0 ? (
                <div className="px-5 py-12 text-center sm:px-8">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
                    <Search aria-hidden="true" className="h-6 w-6" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-slate-900">
                    Nenhum pedido encontrado
                  </h3>
                  <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
                    Ajuste a busca ou o filtro de status para ver outros
                    pedidos.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setQuery("");
                      setStatusFilter("ALL");
                    }}
                    className="mt-4 inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-300"
                  >
                    Limpar filtros
                  </button>
                </div>
              ) : (
                <ul className="space-y-2 p-3 sm:p-4">
                  {visibleOrders.map((order) => {
                    const status = ORDER_STATUS[order.status];
                    const isPending = order.status === "PENDING";
                    const isCheckoutPending =
                      checkoutMutation.isPending &&
                      checkoutMutation.variables === order.id;
                    const isCancelPending =
                      cancelMutation.isPending &&
                      cancelMutation.variables === order.id;
                    const checkoutError =
                      checkoutMutation.isError &&
                      checkoutMutation.variables === order.id;
                    const cancelError =
                      cancelMutation.isError &&
                      cancelMutation.variables === order.id;
                    const checkoutProcessing =
                      checkoutMutation.isSuccess &&
                      checkoutMutation.variables === order.id &&
                      checkoutMutation.data.status === "processing";
                    const isConfirmingCancel = confirmCancelId === order.id;
                    const isBusy = isCheckoutPending || isCancelPending;

                    return (
                      <li
                        key={order.id}
                        className={`rounded-xl border transition-colors ${
                          isPending
                            ? "border-amber-200 bg-amber-50/50 hover:border-amber-300"
                            : "border-slate-200 bg-white hover:border-slate-300"
                        }`}
                      >
                        <div className="flex flex-wrap items-center gap-3 p-3 sm:flex-nowrap sm:gap-4">
                          <div
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset ${
                              isPending
                                ? "bg-amber-100 text-amber-700 ring-amber-200"
                                : "bg-indigo-50 text-indigo-600 ring-indigo-100"
                            }`}
                          >
                            <ShoppingBag
                              aria-hidden="true"
                              className="h-4.5 w-4.5"
                            />
                          </div>

                          <div className="min-w-0 flex-1 basis-full sm:basis-0">
                            <h3 className="truncate text-sm font-semibold text-slate-900">
                              {order.product.name}
                            </h3>
                            <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500">
                              <Package aria-hidden="true" className="h-3 w-3" />
                              {formatDate(order.createdAt)}
                            </p>
                          </div>

                          <span
                            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${status.className}`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${status.dot}`}
                            />
                            {status.label}
                          </span>

                          <p className="shrink-0 text-sm font-bold tabular-nums text-slate-900">
                            {formatBRL(order.totalCents)}
                          </p>

                          {isPending && (
                            <div className="ml-auto flex shrink-0 items-center gap-1.5">
                              {!isConfirmingCancel ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmCancelId(order.id)}
                                    disabled={isBusy}
                                    aria-label="Cancelar pedido"
                                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-300 disabled:cursor-wait disabled:opacity-60"
                                  >
                                    <X
                                      aria-hidden="true"
                                      className="h-3.5 w-3.5"
                                    />
                                  </button>
                                  <button
                                    type="button"
                                    aria-busy={isCheckoutPending}
                                    disabled={isBusy}
                                    onClick={() =>
                                      checkoutMutation.mutate(order.id)
                                    }
                                    className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-2.5 text-[11px] font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 disabled:cursor-wait disabled:opacity-60"
                                  >
                                    {isCheckoutPending ? (
                                      <Loader2
                                        aria-hidden="true"
                                        className="h-3 w-3 animate-spin"
                                      />
                                    ) : (
                                      <CreditCard
                                        aria-hidden="true"
                                        className="h-3 w-3"
                                      />
                                    )}
                                    {isCheckoutPending ? "Abrindo..." : "Pagar"}
                                  </button>
                                </>
                              ) : (
                                <div
                                  role="group"
                                  aria-label="Confirmar cancelamento do pedido"
                                  className="flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-1.5 py-0.5 text-[11px] text-rose-800"
                                >
                                  <button
                                    type="button"
                                    disabled={cancelMutation.isPending}
                                    onClick={() => {
                                      cancelMutation.mutate(order.id);
                                      setConfirmCancelId(null);
                                    }}
                                    className="inline-flex h-6 items-center gap-1 rounded-md bg-rose-600 px-1.5 font-semibold text-white transition hover:bg-rose-700 disabled:opacity-60"
                                  >
                                    {isCancelPending ? (
                                      <Loader2
                                        aria-hidden="true"
                                        className="h-2.5 w-2.5 animate-spin"
                                      />
                                    ) : (
                                      <Check
                                        aria-hidden="true"
                                        className="h-2.5 w-2.5"
                                      />
                                    )}
                                    Sim
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmCancelId(null)}
                                    className="inline-flex h-6 items-center rounded-md px-1.5 font-medium text-slate-600 transition hover:bg-slate-100"
                                  >
                                    Não
                                  </button>
                                </div>
                              )}
                            </div>
                          )}
                        </div>

                        {(checkoutError ||
                          cancelError ||
                          checkoutProcessing) && (
                          <div
                            className={`flex items-center gap-1.5 border-t px-3 py-1.5 text-[11px] ${
                              isPending
                                ? "border-amber-100"
                                : "border-slate-100"
                            }`}
                          >
                            {checkoutError && (
                              <span className="flex items-center gap-1 text-rose-700">
                                <CircleAlert
                                  aria-hidden="true"
                                  className="h-3 w-3"
                                />
                                {checkoutMutation.error instanceof Error
                                  ? checkoutMutation.error.message
                                  : "Não foi possível abrir o pagamento."}
                              </span>
                            )}
                            {cancelError && (
                              <span className="flex items-center gap-1 text-rose-700">
                                <CircleAlert
                                  aria-hidden="true"
                                  className="h-3 w-3"
                                />
                                {cancelMutation.error instanceof Error
                                  ? cancelMutation.error.message
                                  : "Não foi possível cancelar o pedido."}
                              </span>
                            )}
                            {checkoutProcessing && (
                              <span className="flex items-center gap-1 text-amber-700">
                                <Loader2
                                  aria-hidden="true"
                                  className="h-3 w-3 animate-spin"
                                />
                                Pagamento em confirmação.
                              </span>
                            )}
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            <aside className="space-y-4">
              <ShippingAddressCard />
              <section className="overflow-hidden rounded-lg bg-white shadow-sm">
                <div className="bg-indigo-600 px-5 py-5 text-white sm:px-6">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15">
                    <Store aria-hidden="true" className="h-5 w-5" />
                  </div>
                  <h2 className="mt-4 text-lg font-semibold">
                    Sua loja na DigitalStore
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-indigo-100">
                    Gerencie seus produtos, acompanhe pedidos e veja o status da
                    análise da sua loja.
                  </p>
                </div>
                <div className="p-5 sm:px-6">
                  <Link
                    href="/seller"
                    className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white transition hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"
                  >
                    Painel do vendedor
                    <ArrowRight aria-hidden="true" className="h-4 w-4" />
                  </Link>
                </div>
              </section>
            </aside>
          </div>
        )}

        {activeTab === "personal" && (
          <AccountSection
            title="Informações pessoais"
            description="Mantenha seus dados pessoais atualizados para pedidos e entregas."
          />
        )}

        {activeTab === "account" && (
          <AccountSection
            title="Conta"
            description="Gerencie dados de acesso, e-mail e segurança da sua conta."
          />
        )}

        {activeTab === "settings" && (
          <AccountSection
            title="Configurações"
            description="Preferências de notificação e opções gerais da sua conta."
          />
        )}
      </div>
    </section>
  );
}

function AccountSection({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <section className="rounded-xl border border-slate-100 bg-white p-6 shadow-sm sm:p-8">
      <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
      <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">
        {description}
      </p>
      <div className="mt-6 rounded-lg border border-dashed border-slate-200 bg-slate-50/60 px-4 py-10 text-center">
        <p className="text-sm font-medium text-slate-600">
          Em breve nesta seção.
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Conteúdo de {title.toLowerCase()} será adicionado aqui.
        </p>
      </div>
    </section>
  );
}

const EMPTY_ADDRESS: ShippingAddress = {
  postalCode: "",
  street: "",
  number: "",
  complement: "",
  neighborhood: "",
  city: "",
  state: "",
};

function ShippingAddressCard() {
  const queryClient = useQueryClient();
  const addressQuery = useQuery({
    queryKey: ["user-shipping-address"],
    queryFn: getShippingAddress,
    retry: false,
  });
  const [editedAddress, setEditedAddress] = useState<ShippingAddress | null>(
    null,
  );
  const address = editedAddress ?? addressQuery.data ?? EMPTY_ADDRESS;
  const isEditing = editedAddress !== null;
  const saveMutation = useMutation({
    mutationFn: () => saveShippingAddress(address),
    onSuccess: (savedAddress) => {
      queryClient.setQueryData(["user-shipping-address"], savedAddress);
      setEditedAddress(null);
    },
  });

  function updateAddress(field: keyof ShippingAddress, value: string) {
    setEditedAddress((current) => ({
      ...(current ?? address),
      [field]: value,
    }));
  }

  return (
    <section className="rounded-lg bg-white p-5 shadow-sm sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Endereço de entrega ativo
          </h2>
          <p className="mt-1 text-sm leading-5 text-slate-500">
            Este endereço poderá ser selecionado ao criar pedidos com entrega.
          </p>
        </div>
        {isEditing && (
          <button
            type="button"
            onClick={() => setEditedAddress(null)}
            className="shrink-0 text-xs font-semibold text-slate-500 underline underline-offset-2 hover:text-slate-700"
          >
            Cancelar
          </button>
        )}
      </div>

      {addressQuery.isPending ? (
        <p role="status" className="mt-4 text-sm text-slate-500">
          Carregando endereço...
        </p>
      ) : addressQuery.isError ? (
        <div className="mt-4">
          <div
            role="alert"
            className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-3"
          >
            <GoAlertFill
              aria-hidden="true"
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
            />
            <div className="text-sm">
              <p className="font-semibold text-amber-900">
                Não foi possível carregar seu endereço
              </p>
              <p className="mt-0.5 text-xs text-amber-800">
                {addressQuery.error instanceof HttpError &&
                addressQuery.error.status === 401
                  ? "Sua sessão expirou. Entre novamente."
                  : "Verifique sua conexão e tente novamente."}
              </p>
            </div>
          </div>

          <button
            type="button"
            className="mt-3 inline-flex h-9 w-full items-center justify-center gap-1 rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white transition hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
          >
            <Plus aria-hidden="true" className="h-3.5 w-3.5" />
            Cadastrar endereço
          </button>
        </div>
      ) : (
        <form
          className="mt-4 space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            saveMutation.mutate();
          }}
        >
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                ["postalCode", "CEP"],
                ["street", "Rua"],
                ["number", "Número"],
                ["complement", "Complemento"],
                ["neighborhood", "Bairro"],
                ["city", "Cidade"],
                ["state", "UF"],
              ] as const
            ).map(([field, label]) => (
              <label key={field} className="text-xs font-medium text-slate-600">
                {label}
                <input
                  value={address[field] ?? ""}
                  onChange={(event) => updateAddress(field, event.target.value)}
                  required={field !== "complement"}
                  maxLength={
                    field === "postalCode"
                      ? 9
                      : field === "state"
                        ? 2
                        : undefined
                  }
                  pattern={
                    field === "postalCode"
                      ? "\\d{5}-?\\d{3}"
                      : field === "state"
                        ? "[A-Za-z]{2}"
                        : undefined
                  }
                  inputMode={field === "postalCode" ? "numeric" : undefined}
                  autoComplete={FIELD_AUTOCOMPLETE[field]}
                  className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-2 text-sm text-slate-800 transition focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                />
              </label>
            ))}
          </div>
          <button
            type="submit"
            disabled={saveMutation.isPending}
            aria-busy={saveMutation.isPending}
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white transition hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 disabled:cursor-wait disabled:opacity-60"
          >
            {saveMutation.isPending && (
              <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
            )}
            {saveMutation.isPending ? "Salvando..." : "Salvar endereço ativo"}
          </button>
          {saveMutation.isSuccess && (
            <p role="status" className="text-xs text-emerald-700">
              Endereço salvo com segurança.
            </p>
          )}
          {saveMutation.isError && (
            <p role="alert" className="text-xs text-rose-700">
              {saveMutation.error instanceof Error
                ? saveMutation.error.message
                : "Não foi possível salvar o endereço."}
            </p>
          )}
        </form>
      )}
    </section>
  );
}
