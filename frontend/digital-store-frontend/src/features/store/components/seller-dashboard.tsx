"use client";

import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowUpRight, CircleAlert, Plus } from "lucide-react";
import { HttpError } from "@/lib/http";
import { formatBRL, formatDate } from "@/lib/format";
import {
  activateStore,
  createStore,
  deactivateStore,
  getMyAdditionalStoreRequests,
  getMyStores,
  getStoreAudit,
  getStoreChangeRequests,
  getSellerOrders,
  getSellerProducts,
  getStoreSummary,
  requestAdditionalStore,
  requestStoreChanges,
  submitStoreForReview,
} from "@/service/store/store-service";
import type {
  CreateStoreInput,
  StoreInterface,
  StoreStatus,
} from "@/service/store/store-interface";
import { CreateProductForm } from "@/features/product/components/product-form";
import {
  createCategory,
  getCategories,
} from "@/service/product/product-service";

const STATUS_LABEL: Record<StoreStatus, string> = {
  DRAFT: "Rascunho",
  PENDING_REVIEW: "Em análise",
  APPROVED: "Aprovada",
  REJECTED: "Rejeitada",
  SUSPENDED: "Suspensa",
};

function getErrorMessage(error: unknown) {
  if (error instanceof HttpError && error.status === 401) {
    return "A autenticação ainda não foi integrada. Entre na sua conta quando o acesso estiver disponível.";
  }
  if (error instanceof HttpError && error.status === 403) {
    return "Sua conta não tem permissão para esta operação.";
  }
  return error instanceof Error ? error.message : "Não foi possível concluir a operação.";
}

function StoreApplicationForm({ onCreated }: { onCreated: () => void }) {
  const mutation = useMutation({ mutationFn: createStore });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const input: CreateStoreInput = {
      name: String(form.get("name")).trim(),
      description: String(form.get("description")).trim() || undefined,
      legalName: String(form.get("legalName")).trim(),
      document: String(form.get("document")).trim(),
      address: {
        postalCode: String(form.get("postalCode")).replace(/\D/g, ""),
        street: String(form.get("street")).trim(),
        number: String(form.get("number")).trim(),
        complement: String(form.get("complement")).trim() || undefined,
        neighborhood: String(form.get("neighborhood")).trim(),
        city: String(form.get("city")).trim(),
        state: String(form.get("state")).trim().toUpperCase(),
      },
      payout: {
        holderName: String(form.get("holderName")).trim(),
        keyType: String(form.get("keyType")).trim(),
        key: String(form.get("key")).trim(),
      },
    };
    mutation.mutate(input, { onSuccess: onCreated });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"
    >
      <div>
        <h2 className="text-lg font-semibold text-slate-900">Solicitar uma loja</h2>
        <p className="mt-1 text-sm text-slate-500">
          Preencha os dados do vendedor. Os dados legais e de repasse são protegidos no backend.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="name" label="Nome público da loja" required maxLength={80} />
        <TextField name="legalName" label="Nome legal" required maxLength={160} />
        <TextField name="document" label="CPF ou CNPJ" required />
        <TextField name="description" label="Descrição" maxLength={1000} />
      </div>
      <fieldset className="space-y-3">
        <legend className="text-sm font-semibold text-slate-800">Endereço</legend>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <TextField name="postalCode" label="CEP (8 dígitos)" required maxLength={9} />
          <TextField name="street" label="Rua" required />
          <TextField name="number" label="Número" required />
          <TextField name="complement" label="Complemento" />
          <TextField name="neighborhood" label="Bairro" required />
          <TextField name="city" label="Cidade" required />
          <TextField name="state" label="UF" required maxLength={2} />
        </div>
      </fieldset>
      <fieldset className="space-y-3">
        <legend className="text-sm font-semibold text-slate-800">Dados de repasse</legend>
        <div className="grid gap-3 sm:grid-cols-3">
          <TextField name="holderName" label="Titular" required />
          <label className="block text-xs font-medium text-slate-600">
            Tipo de chave
            <select
              name="keyType"
              required
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800"
            >
              <option value="">Selecione</option>
              <option value="CPF">CPF</option>
              <option value="CNPJ">CNPJ</option>
              <option value="EMAIL">E-mail</option>
              <option value="PHONE">Telefone</option>
              <option value="RANDOM">Aleatória</option>
            </select>
          </label>
          <TextField name="key" label="Chave" required />
        </div>
      </fieldset>
      {mutation.isError && <ErrorBanner error={mutation.error} />}
      <button
        type="submit"
        disabled={mutation.isPending}
        className="inline-flex h-11 items-center gap-2 rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
      >
        <Plus aria-hidden="true" className="h-4 w-4" />
        {mutation.isPending ? "Enviando..." : "Criar rascunho"}
      </button>
    </form>
  );
}

function TextField({
  name,
  label,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className="block min-w-0 text-xs font-medium text-slate-600">
      {label}
      <input
        {...props}
        name={name}
        className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
      />
    </label>
  );
}

function ErrorBanner({ error }: { error: unknown }) {
  return (
    <p
      role="alert"
      className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
    >
      <CircleAlert aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
      {getErrorMessage(error)}
    </p>
  );
}

function StoreStatusCard({
  store,
  onRefresh,
}: {
  store: StoreInterface;
  onRefresh: () => void;
}) {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: async (action: "submit" | "activate" | "deactivate") => {
      if (action === "submit") return submitStoreForReview(store.id);
      if (action === "activate") return activateStore(store.id);
      return deactivateStore(store.id);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["my-stores"] });
      onRefresh();
    },
  });
  const action =
    store.status === "DRAFT" || store.status === "REJECTED"
      ? "submit"
      : store.status === "APPROVED"
        ? store.isActive
          ? "deactivate"
          : "activate"
        : null;
  const actionLabel =
    action === "submit"
      ? "Enviar para análise"
      : action === "activate"
        ? "Ativar loja"
        : "Desativar loja";

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="truncate text-lg font-semibold text-slate-900">{store.name}</h2>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
              {STATUS_LABEL[store.status]}
            </span>
            {store.isActive && (
              <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                Loja ativa
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-slate-500">{store.description || store.slug}</p>
        </div>
        {store.status === "APPROVED" && (
          <Link
            href={`/stores/${encodeURIComponent(store.slug)}`}
            className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-800"
          >
            Ver loja pública <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
          </Link>
        )}
      </div>
      {store.rejectionReason && (
        <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
          Motivo da rejeição: {store.rejectionReason}
        </p>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        {action && (
          <button
            type="button"
            onClick={() => mutation.mutate(action)}
            disabled={mutation.isPending}
            className="h-10 rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            {mutation.isPending ? "Atualizando..." : actionLabel}
          </button>
        )}
        {mutation.isError && <span className="text-sm text-rose-700">{getErrorMessage(mutation.error)}</span>}
      </div>
    </article>
  );
}

export function SellerDashboard() {
  const queryClient = useQueryClient();
  const [additionalReason, setAdditionalReason] = useState("");
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryDescription, setNewCategoryDescription] = useState("");
  const [storeNameChange, setStoreNameChange] = useState("");
  const [storeDescriptionChange, setStoreDescriptionChange] = useState("");
  const [showProductForm, setShowProductForm] = useState(false);
  const storesQuery = useQuery({
    queryKey: ["my-stores"],
    queryFn: getMyStores,
  });
  const requestsQuery = useQuery({
    queryKey: ["my-additional-store-requests"],
    queryFn: getMyAdditionalStoreRequests,
    enabled: storesQuery.isSuccess,
  });
  const stores = storesQuery.data ?? [];
  const activeStore = stores.find((store) => store.isActive) ?? null;
  const allowedAdditionalDraft =
    requestsQuery.data?.some((request) => request.status === "APPROVED") ?? false;
  const summaryQuery = useQuery({
    queryKey: ["store-summary", activeStore?.id],
    queryFn: () => getStoreSummary(activeStore!.id),
    enabled: !!activeStore,
  });
  const productsQuery = useQuery({
    queryKey: ["seller-products", activeStore?.id],
    queryFn: () => getSellerProducts(activeStore!.id),
    enabled: !!activeStore,
  });
  const ordersQuery = useQuery({
    queryKey: ["seller-orders", activeStore?.id],
    queryFn: () => getSellerOrders(activeStore!.id),
    enabled: !!activeStore,
  });
  const changeRequestsQuery = useQuery({
    queryKey: ["store-change-requests", activeStore?.id],
    queryFn: () => getStoreChangeRequests(activeStore!.id),
    enabled: !!activeStore,
  });
  const auditQuery = useQuery({
    queryKey: ["store-audit", activeStore?.id],
    queryFn: () => getStoreAudit(activeStore!.id),
    enabled: !!activeStore,
  });
  const requestMutation = useMutation({
    mutationFn: requestAdditionalStore,
    onSuccess: async () => {
      setAdditionalReason("");
      await queryClient.invalidateQueries({ queryKey: ["my-additional-store-requests"] });
    },
  });
  const categoryMutation = useMutation({
    mutationFn: createCategory,
    onSuccess: async () => {
      setNewCategoryName("");
      setNewCategoryDescription("");
      await queryClient.invalidateQueries({ queryKey: ["categories"] });
    },
  });
  const storeChangeMutation = useMutation({
    mutationFn: (changes: { name?: string; description?: string }) =>
      requestStoreChanges(activeStore!.id, changes),
    onSuccess: async () => {
      setStoreNameChange("");
      setStoreDescriptionChange("");
      await queryClient.invalidateQueries({ queryKey: ["store-change-requests", activeStore?.id] });
    },
  });

  const canCreateStore = stores.length === 0 || allowedAdditionalDraft;
  const sortedOrders = useMemo(
    () => [...(ordersQuery.data ?? [])].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)),
    [ordersQuery.data],
  );

  return (
    <section className="min-h-full bg-slate-50">
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-indigo-600">Painel do vendedor</p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">Minhas lojas</h1>
            <p className="mt-2 text-sm text-slate-500">
              Acompanhe a análise, publique produtos e consulte suas vendas.
            </p>
          </div>
          <Link href="/" className="text-sm font-medium text-indigo-600 hover:text-indigo-800">
            Voltar ao catálogo
          </Link>
        </header>

        {storesQuery.isError ? (
          <ErrorBanner error={storesQuery.error} />
        ) : storesQuery.isPending ? (
          <p role="status" className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-500">
            Carregando suas lojas...
          </p>
        ) : (
          <>
            <div className="space-y-4">
              {stores.map((store) => (
                <StoreStatusCard
                  key={store.id}
                  store={store}
                  onRefresh={() => {
                    void queryClient.invalidateQueries({ queryKey: ["my-stores"] });
                  }}
                />
              ))}
            </div>

            {stores.length > 0 && (
              <>
              <section className="rounded-2xl border border-slate-200 bg-white p-5">
                <h2 className="text-lg font-semibold text-slate-900">Solicitar outra loja</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Lojas adicionais precisam de aprovação administrativa.
                </p>
                <form
                  className="mt-4 flex flex-col gap-3 sm:flex-row"
                  onSubmit={(event) => {
                    event.preventDefault();
                    requestMutation.mutate(additionalReason);
                  }}
                >
                  <textarea
                    value={additionalReason}
                    onChange={(event) => setAdditionalReason(event.target.value)}
                    required
                    minLength={10}
                    maxLength={500}
                    rows={2}
                    placeholder="Explique por que você precisa de outra loja (10 a 500 caracteres)."
                    className="min-h-20 flex-1 rounded-lg border border-slate-200 p-3 text-sm text-slate-800"
                  />
                  <button
                    type="submit"
                    disabled={requestMutation.isPending}
                    className="h-11 self-start rounded-lg border border-indigo-200 px-4 text-sm font-semibold text-indigo-700 hover:bg-indigo-50 disabled:opacity-60"
                  >
                    {requestMutation.isPending ? "Enviando..." : "Enviar pedido"}
                  </button>
                </form>
                {requestMutation.isError && <p className="mt-3 text-sm text-rose-700">{getErrorMessage(requestMutation.error)}</p>}
                {requestsQuery.data?.map((request) => (
                  <p key={request.id} className="mt-2 text-xs text-slate-500">
                    Pedido de {formatDate(request.createdAt)}: {request.status}
                    {request.reviewReason ? ` — ${request.reviewReason}` : ""}
                  </p>
                ))}
              </section>
              {requestsQuery.isError && <p className="text-sm text-rose-700">{getErrorMessage(requestsQuery.error)}</p>}
              </>
            )}

            {canCreateStore && (
              <StoreApplicationForm
                onCreated={() => {
                  void queryClient.invalidateQueries({ queryKey: ["my-stores"] });
                }}
              />
            )}

            {activeStore && (
              <>
                <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {[
                    ["Produtos", summaryQuery.data?.productsCount ?? (summaryQuery.isPending ? "..." : "—")],
                    ["Pedidos", summaryQuery.data?.ordersCount ?? (summaryQuery.isPending ? "..." : "—")],
                    ["Vendas concluídas", summaryQuery.data?.salesCount ?? (summaryQuery.isPending ? "..." : "—")],
                    ["Receita", summaryQuery.data ? formatBRL(summaryQuery.data.revenueCents) : summaryQuery.isPending ? "..." : "—"],
                  ].map(([label, value]) => (
                    <article key={String(label)} className="rounded-xl border border-slate-200 bg-white p-4">
                      <p className="text-sm text-slate-500">{label}</p>
                      <p className="mt-2 text-2xl font-semibold text-slate-900">{value}</p>
                    </article>
                  ))}
                </section>
                {summaryQuery.isError && <ErrorBanner error={summaryQuery.error} />}

                <section className="rounded-2xl border border-slate-200 bg-white p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-semibold text-slate-900">Produtos da loja ativa</h2>
                      <p className="mt-1 text-sm text-slate-500">{activeStore.name}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowProductForm((value) => !value)}
                      className="inline-flex h-10 items-center gap-2 rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white hover:bg-indigo-700"
                    >
                      <Plus aria-hidden="true" className="h-4 w-4" />
                      Novo produto
                    </button>
                  </div>
                  {showProductForm && (
                    <div className="mt-5 rounded-xl bg-slate-950 p-4 sm:p-6">
                      <CreateProductForm
                        storeId={activeStore.id}
                        invalidateQueryKey={["seller-products", activeStore.id]}
                        onCancel={() => setShowProductForm(false)}
                        onSuccess={() => setShowProductForm(false)}
                      />
                    </div>
                  )}
                  {productsQuery.isError ? (
                    <p className="mt-4 text-sm text-rose-700">{getErrorMessage(productsQuery.error)}</p>
                  ) : productsQuery.isPending ? (
                    <p role="status" className="mt-4 text-sm text-slate-500">Carregando produtos...</p>
                  ) : productsQuery.data?.length ? (
                    <ul className="mt-4 divide-y divide-slate-100">
                      {productsQuery.data.map((product) => (
                        <li key={product.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                          <div>
                            <p className="font-medium text-slate-800">{product.name}</p>
                            <p className="text-xs text-slate-500">{product.category?.name} · {product.salesCount} vendas · {product.reviewsCount} avaliações</p>
                          </div>
                          <span className="text-sm font-semibold text-slate-800">{formatBRL(product.priceCents)}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-4 text-sm text-slate-500">Ainda não há produtos nesta loja.</p>
                  )}
                </section>

                <CategoryCreator
                  name={newCategoryName}
                  description={newCategoryDescription}
                  isPending={categoryMutation.isPending}
                  error={categoryMutation.isError ? categoryMutation.error : null}
                  onNameChange={setNewCategoryName}
                  onDescriptionChange={setNewCategoryDescription}
                  onSubmit={(event) => {
                    event.preventDefault();
                    categoryMutation.mutate({
                      name: newCategoryName.trim(),
                      description: newCategoryDescription.trim() || undefined,
                    });
                  }}
                />

                <section className="rounded-2xl border border-slate-200 bg-white p-5">
                  <h2 className="text-lg font-semibold text-slate-900">Alterações da loja</h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Mudanças após aprovação passam por análise antes de serem aplicadas.
                  </p>
                  <form
                    className="mt-4 grid gap-3 sm:grid-cols-2"
                    onSubmit={(event) => {
                      event.preventDefault();
                      const changes: { name?: string; description?: string } = {};
                      if (storeNameChange.trim()) changes.name = storeNameChange.trim();
                      if (storeDescriptionChange.trim()) changes.description = storeDescriptionChange.trim();
                      if (Object.keys(changes).length > 0) storeChangeMutation.mutate(changes);
                    }}
                  >
                    <input
                      value={storeNameChange}
                      onChange={(event) => setStoreNameChange(event.target.value)}
                      maxLength={80}
                      placeholder="Novo nome público (opcional)"
                      className="h-10 rounded-lg border border-slate-200 px-3 text-sm"
                    />
                    <input
                      value={storeDescriptionChange}
                      onChange={(event) => setStoreDescriptionChange(event.target.value)}
                      maxLength={1000}
                      placeholder="Nova descrição (opcional)"
                      className="h-10 rounded-lg border border-slate-200 px-3 text-sm"
                    />
                    <button
                      type="submit"
                      disabled={storeChangeMutation.isPending || (!storeNameChange.trim() && !storeDescriptionChange.trim())}
                      className="h-10 w-fit rounded-lg border border-indigo-200 px-4 text-sm font-semibold text-indigo-700 hover:bg-indigo-50 disabled:opacity-50 sm:col-span-2"
                    >
                      {storeChangeMutation.isPending ? "Enviando..." : "Solicitar alteração"}
                    </button>
                  </form>
                  {storeChangeMutation.isError && <p className="mt-3 text-sm text-rose-700">{getErrorMessage(storeChangeMutation.error)}</p>}
                  <div className="mt-4 grid gap-5 border-t border-slate-100 pt-4 sm:grid-cols-2">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-800">Solicitações</h3>
                      {changeRequestsQuery.isError ? (
                        <p className="mt-2 text-xs text-rose-700">{getErrorMessage(changeRequestsQuery.error)}</p>
                      ) : changeRequestsQuery.isPending ? (
                        <p className="mt-2 text-xs text-slate-500">Carregando solicitações...</p>
                      ) : changeRequestsQuery.data?.length ? (
                        <ul className="mt-2 space-y-2 text-xs text-slate-500">
                          {changeRequestsQuery.data.map((request) => (
                            <li key={request.id}>
                              {request.status} · {formatDate(request.createdAt)}
                              {request.reviewReason ? ` — ${request.reviewReason}` : ""}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-2 text-xs text-slate-500">Nenhuma alteração solicitada.</p>
                      )}
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-slate-800">Histórico da loja</h3>
                      {auditQuery.isError ? (
                        <p className="mt-2 text-xs text-rose-700">{getErrorMessage(auditQuery.error)}</p>
                      ) : auditQuery.isPending ? (
                        <p className="mt-2 text-xs text-slate-500">Carregando histórico...</p>
                      ) : auditQuery.data?.length ? (
                        <ul className="mt-2 space-y-2 text-xs text-slate-500">
                          {auditQuery.data.slice(0, 5).map((entry) => (
                            <li key={entry.id}>{entry.action} · {formatDate(entry.createdAt)}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-2 text-xs text-slate-500">Nenhum evento registrado.</p>
                      )}
                    </div>
                  </div>
                </section>

                <section className="rounded-2xl border border-slate-200 bg-white p-5">
                  <h2 className="text-lg font-semibold text-slate-900">Pedidos recentes</h2>
                  {ordersQuery.isError ? (
                    <p className="mt-3 text-sm text-rose-700">{getErrorMessage(ordersQuery.error)}</p>
                  ) : ordersQuery.isPending ? (
                    <p role="status" className="mt-3 text-sm text-slate-500">Carregando pedidos...</p>
                  ) : sortedOrders.length ? (
                    <div className="mt-3 overflow-x-auto">
                      <table className="w-full min-w-[640px] text-left text-sm">
                        <thead className="text-xs text-slate-500">
                          <tr><th className="py-2">Produto</th><th>Cliente</th><th>Status</th><th>Valor</th><th>Data</th></tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {sortedOrders.slice(0, 10).map((order) => (
                            <tr key={order.id}>
                              <td className="py-3 font-medium text-slate-800">{order.product.name}</td>
                              <td className="text-slate-600">{order.customerName}</td>
                              <td className="text-slate-600">{order.status}</td>
                              <td className="text-slate-600">{formatBRL(order.totalCents)}</td>
                              <td className="text-slate-500">{formatDate(order.createdAt)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="mt-3 text-sm text-slate-500">Nenhum pedido registrado.</p>
                  )}
                </section>
              </>
            )}
          </>
        )}
      </div>
    </section>
  );
}

function CategoryCreator({
  name,
  description,
  isPending,
  error,
  onNameChange,
  onDescriptionChange,
  onSubmit,
}: {
  name: string;
  description: string;
  isPending: boolean;
  error: unknown | null;
  onNameChange: (value: string) => void;
  onDescriptionChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  const categoriesQuery = useQuery({
    queryKey: ["categories"],
    queryFn: getCategories,
  });
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5">
      <h2 className="text-lg font-semibold text-slate-900">Categorias de produtos</h2>
      <p className="mt-1 text-sm text-slate-500">
        {categoriesQuery.isError
          ? "Não foi possível carregar as categorias."
          : categoriesQuery.isPending
            ? "Carregando categorias..."
            : categoriesQuery.data?.map((category) => category.name).join(" · ") || "Nenhuma categoria cadastrada"}
      </p>
      <form className="mt-4 grid gap-3 sm:grid-cols-[1fr_2fr_auto]" onSubmit={onSubmit}>
        <input
          value={name}
          onChange={(event) => onNameChange(event.target.value)}
          required
          maxLength={80}
          placeholder="Nova categoria"
          className="h-10 rounded-lg border border-slate-200 px-3 text-sm"
        />
        <input
          value={description}
          onChange={(event) => onDescriptionChange(event.target.value)}
          maxLength={500}
          placeholder="Descrição opcional"
          className="h-10 rounded-lg border border-slate-200 px-3 text-sm"
        />
        <button
          type="submit"
          disabled={isPending}
          className="h-10 rounded-lg border border-indigo-200 px-4 text-sm font-semibold text-indigo-700 hover:bg-indigo-50 disabled:opacity-60"
        >
          Criar categoria
        </button>
      </form>
      {error !== null && <ErrorBanner error={error} />}
    </section>
  );
}
