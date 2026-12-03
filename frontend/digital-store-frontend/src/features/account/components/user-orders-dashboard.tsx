"use client";

import Link from "next/link";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  CircleAlert,
  CircleUserRound,
  CreditCard,
  LucideStore,
  Plus,
  ShoppingBag,
  Store,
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

const ORDER_STATUS: Record<OrderStatus, { label: string; className: string }> =
  {
    PENDING: {
      label: "Aguardando pagamento",
      className: "bg-amber-50 text-amber-700 ring-amber-600/15",
    },
    PAID: {
      label: "Pago",
      className: "bg-emerald-50 text-emerald-700 ring-emerald-600/15",
    },
    CANCELLED: {
      label: "Cancelado",
      className: "bg-slate-100 text-slate-600 ring-slate-500/10",
    },
    EXPIRED: {
      label: "Expirado",
      className: "bg-slate-100 text-slate-600 ring-slate-500/10",
    },
    REFUNDED: {
      label: "Reembolsado",
      className: "bg-violet-50 text-violet-700 ring-violet-600/15",
    },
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

  return (
    <section className="min-h-full bg-slate-50">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <header className="mb-7 flex flex-col gap-5 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              <CircleUserRound aria-hidden="true" className="h-4 w-4" />
              Sua conta
            </div>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
              Bem-vindo à sua área
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600 sm:text-base">
              Acompanhe seus pedidos e acesse as ferramentas da sua loja em um
              só lugar.
            </p>
          </div>

          <Link
            href="/seller"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            <LucideStore size={17} />
            Painel do vendedor
          </Link>
        </header>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(17rem,0.8fr)]">
          <section className="overflow-hidden rounded-lg bg-white shadow-sm">
            <header className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  Meus pedidos
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Consulte valores e acompanhe o status das suas compras.
                </p>
              </div>
              {ordersQuery.isSuccess && (
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                  {ordersQuery.data.length}{" "}
                  {ordersQuery.data.length === 1 ? "pedido" : "pedidos"}
                </span>
              )}
            </header>

            {ordersQuery.isPending ? (
              <div
                role="status"
                aria-label="Carregando seus pedidos"
                className="space-y-3 p-5 sm:p-6"
              >
                {Array.from({ length: 3 }, (_, index) => (
                  <div
                    key={index}
                    className="flex animate-pulse items-center gap-4 rounded-xl border border-slate-100 p-4"
                  >
                    <div className="h-11 w-11 rounded-xl bg-slate-100" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 w-2/3 rounded bg-slate-100" />
                      <div className="h-3 w-1/3 rounded bg-slate-100" />
                    </div>
                    <div className="h-5 w-16 rounded bg-slate-100" />
                  </div>
                ))}
                <span className="sr-only">Carregando seus pedidos...</span>
              </div>
            ) : ordersQuery.isError ? (
              <div
                role="alert"
                className="m-5 flex flex-col items-start gap-4 rounded-xl border border-rose-200 bg-rose-50 p-4 sm:m-6 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-3 text-sm text-rose-800">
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
                <button
                  type="button"
                  onClick={() => void ordersQuery.refetch()}
                  className="text-sm font-semibold text-rose-800 underline underline-offset-4"
                >
                  Tentar novamente
                </button>
              </div>
            ) : ordersQuery.data.length === 0 ? (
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
                <Link
                  href="/"
                  className="mt-5 inline-flex h-10 items-center gap-2 rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white transition hover:bg-indigo-700"
                >
                  Explorar produtos
                  <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </Link>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 px-4 sm:px-6">
                {ordersQuery.data.map((order) => {
                  const status = ORDER_STATUS[order.status];
                  return (
                    <li
                      key={order.id}
                      className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-5 sm:py-5"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                          <ShoppingBag aria-hidden="true" className="h-5 w-5" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="truncate text-sm font-semibold text-slate-900 sm:text-base">
                            {order.product.name}
                          </h3>
                          <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                            Pedido em {formatDate(order.createdAt)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-3 pl-14 sm:justify-end sm:pl-0">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${status.className}`}
                        >
                          {status.label}
                        </span>
                        <p className="whitespace-nowrap text-sm font-bold text-slate-900 sm:text-base">
                          {formatBRL(order.totalCents)}
                        </p>
                      </div>
                      {order.status === "PENDING" && (
                        <div className="flex flex-col items-start gap-1 pl-14 sm:pl-0">
                          <button
                            type="button"
                            disabled={
                              checkoutMutation.isPending ||
                              cancelMutation.isPending
                            }
                            onClick={() => checkoutMutation.mutate(order.id)}
                            className="inline-flex h-9 items-center gap-2 rounded-lg bg-indigo-600 px-3 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-wait disabled:opacity-60"
                          >
                            <CreditCard
                              aria-hidden="true"
                              className="h-4 w-4"
                            />
                            {checkoutMutation.isPending &&
                            checkoutMutation.variables === order.id
                              ? "Abrindo pagamento..."
                              : "Comprar"}
                          </button>
                          <button
                            type="button"
                            disabled={
                              cancelMutation.isPending ||
                              checkoutMutation.isPending
                            }
                            onClick={() => {
                              if (
                                window.confirm("Deseja cancelar este pedido?")
                              ) {
                                cancelMutation.mutate(order.id);
                              }
                            }}
                            className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 transition hover:border-rose-200 hover:text-rose-700 disabled:cursor-wait disabled:opacity-60"
                          >
                            <X aria-hidden="true" className="h-4 w-4" />
                            {cancelMutation.isPending &&
                            cancelMutation.variables === order.id
                              ? "Cancelando..."
                              : "Cancelar pedido"}
                          </button>
                          {checkoutMutation.isError &&
                            checkoutMutation.variables === order.id && (
                              <p role="alert" className="text-xs text-rose-700">
                                {checkoutMutation.error instanceof Error
                                  ? checkoutMutation.error.message
                                  : "Não foi possível abrir o pagamento."}
                              </p>
                            )}
                          {cancelMutation.isError &&
                            cancelMutation.variables === order.id && (
                              <p role="alert" className="text-xs text-rose-700">
                                {cancelMutation.error instanceof Error
                                  ? cancelMutation.error.message
                                  : "Não foi possível cancelar o pedido."}
                              </p>
                            )}
                          {checkoutMutation.isSuccess &&
                            checkoutMutation.variables === order.id &&
                            checkoutMutation.data.status === "processing" && (
                              <p
                                role="status"
                                className="text-xs text-amber-700"
                              >
                                Pagamento em confirmação. Atualize os pedidos em
                                instantes.
                              </p>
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
                  className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white transition hover:bg-indigo-700"
                >
                  Painel do vendedor
                  <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </Link>
              </div>
            </section>
          </aside>
        </div>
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
  const saveMutation = useMutation({
    mutationFn: () => saveShippingAddress(address),
    onSuccess: (savedAddress) => {
      queryClient.setQueryData(["user-shipping-address"], savedAddress);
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
      <h2 className="text-lg font-semibold text-slate-900">
        Endereço de entrega ativo
      </h2>
      <p className="mt-1 text-sm leading-5 text-slate-500">
        Este endereço poderá ser selecionado ao criar pedidos com entrega.
      </p>
      {addressQuery.isPending ? (
        <p role="status" className="mt-4 text-sm text-slate-500">
          Carregando endereço...
        </p>
      ) : addressQuery.isError ? (
        <div role="alert" className="mt-4 text-sm text-rose-700">
          {addressQuery.error instanceof HttpError &&
          addressQuery.error.status === 401 ? (
            "Sua sessão expirou. Entre novamente para gerenciar seu endereço."
          ) : (
            <div className="flex flex-col gap-1 bg-orange-50 p-4 rounded-lg border border-orange-200">
              <div className="flex items-start gap-2 text-sm font-semibold">
                <div className="flex p-1 items-center justify-center rounded-sm bg-orange-100 text-rose-700">
                  <GoAlertFill size={12} className="text-orange-800" />
                </div>
                <div>
                  <p className="text-sm text-gray-600 font-semibold">
                    Não foi possível carregar seu endereço.
                  </p>
                  <span className="text-xs text-gray-400">
                    Sincronize novamente ou cadastre um novo endereço principal.
                  </span>
                </div>
              </div>
            </div>
          )}

          <button className="flex items-center justify-center gap-1 w-full bg-black text-white rounded-lg px-3 h-10 text-xs font-semibold mt-4 cursor-pointer hover:bg-black/80 transition">
            <Plus size={12} /> Cadastrar endereço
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
                      ? 8
                      : field === "state"
                        ? 2
                        : undefined
                  }
                  pattern={
                    field === "postalCode"
                      ? "\\d{8}"
                      : field === "state"
                        ? "[A-Za-z]{2}"
                        : undefined
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-2 text-sm text-slate-800"
                />
              </label>
            ))}
          </div>
          <button
            type="submit"
            disabled={saveMutation.isPending}
            className="h-10 w-full rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-wait disabled:opacity-60"
          >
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
