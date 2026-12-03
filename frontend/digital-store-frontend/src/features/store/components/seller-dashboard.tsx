"use client";

import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowUpRight,
  BarChart3,
  Boxes,
  Check,
  ChevronDown,
  CircleAlert,
  Clock,
  DollarSign,
  Loader2,
  Plus,
  Send,
  Settings2,
  ShoppingBag,
  Store,
  Tag,
  X,
} from "lucide-react";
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

const STATUS_STYLE: Record<StoreStatus, string> = {
  DRAFT: "bg-slate-100 text-slate-700 ring-slate-500/10",
  PENDING_REVIEW: "bg-amber-50 text-amber-700 ring-amber-600/15",
  APPROVED: "bg-emerald-50 text-emerald-700 ring-emerald-600/15",
  REJECTED: "bg-rose-50 text-rose-700 ring-rose-600/15",
  SUSPENDED: "bg-violet-50 text-violet-700 ring-violet-600/15",
};

function getErrorMessage(error: unknown) {
  if (error instanceof HttpError && error.status === 401) {
    return "A autenticação ainda não foi integrada. Entre na sua conta quando o acesso estiver disponível.";
  }
  if (error instanceof HttpError && error.status === 403) {
    return "Sua conta não tem permissão para esta operação.";
  }
  return error instanceof Error
    ? error.message
    : "Não foi possível concluir a operação.";
}

function ErrorBanner({ error }: { error: unknown }) {
  return (
    <p
      role="alert"
      className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700"
    >
      <CircleAlert aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
      {getErrorMessage(error)}
    </p>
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
        className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
      />
    </label>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <fieldset className="space-y-3">
      <legend className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
        {title}
      </legend>
      {children}
    </fieldset>
  );
}

function Card({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-lg border border-slate-200 bg-white shadow-sm ${className}`}
    >
      {children}
    </div>
  );
}

function SectionHeader({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: typeof Store;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="flex min-w-0 items-start gap-3">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
          <Icon aria-hidden="true" className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-slate-900">{title}</h2>
          {description && (
            <p className="mt-0.5 text-sm text-slate-500">{description}</p>
          )}
        </div>
      </div>
      {action}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                             Store application                              */
/* -------------------------------------------------------------------------- */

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
    <Card className="p-5 sm:p-6">
      <SectionHeader
        icon={Store}
        title="Solicitar uma loja"
        description="Preencha os dados do vendedor. Dados legais e de repasse são protegidos no backend."
      />

      <form onSubmit={handleSubmit} className="mt-5 space-y-5">
        <Section title="Identificação">
          <div className="grid gap-3 sm:grid-cols-2">
            <TextField
              name="name"
              label="Nome público da loja"
              required
              maxLength={80}
            />
            <TextField
              name="legalName"
              label="Nome legal"
              required
              maxLength={160}
            />
            <TextField name="document" label="CPF ou CNPJ" required />
            <TextField name="description" label="Descrição" maxLength={1000} />
          </div>
        </Section>

        <Section title="Endereço">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <TextField
              name="postalCode"
              label="CEP (8 dígitos)"
              required
              maxLength={9}
            />
            <TextField name="street" label="Rua" required />
            <TextField name="number" label="Número" required />
            <TextField name="complement" label="Complemento" />
            <TextField name="neighborhood" label="Bairro" required />
            <TextField name="city" label="Cidade" required />
            <TextField name="state" label="UF" required maxLength={2} />
          </div>
        </Section>

        <Section title="Dados de repasse">
          <div className="grid gap-3 sm:grid-cols-3">
            <TextField name="holderName" label="Titular" required />
            <label className="block text-xs font-medium text-slate-600">
              Tipo de chave
              <div className="relative mt-1">
                <select
                  name="keyType"
                  required
                  className="h-10 w-full appearance-none rounded-lg border border-slate-200 bg-white px-3 pr-9 text-sm text-slate-800 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                >
                  <option value="">Selecione</option>
                  <option value="CPF">CPF</option>
                  <option value="CNPJ">CNPJ</option>
                  <option value="EMAIL">E-mail</option>
                  <option value="PHONE">Telefone</option>
                  <option value="RANDOM">Aleatória</option>
                </select>
                <ChevronDown
                  aria-hidden="true"
                  className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                />
              </div>
            </label>
            <TextField name="key" label="Chave" required />
          </div>
        </Section>

        {mutation.isError && <ErrorBanner error={mutation.error} />}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={mutation.isPending}
            aria-busy={mutation.isPending}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white transition hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 disabled:cursor-wait disabled:opacity-60"
          >
            {mutation.isPending ? (
              <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
            ) : (
              <Plus aria-hidden="true" className="h-4 w-4" />
            )}
            {mutation.isPending ? "Enviando..." : "Criar rascunho"}
          </button>
          <p className="text-xs text-slate-500">
            Você poderá revisar os dados antes de enviar para análise.
          </p>
        </div>
      </form>
    </Card>
  );
}

/* -------------------------------------------------------------------------- */
/*                              Store status card                             */
/* -------------------------------------------------------------------------- */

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
    <div
      className={`rounded-lg border bg-white shadow-sm ${
        store.isActive ? "border-emerald-200" : "border-slate-200"
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3 p-4 sm:p-5">
        <div className="flex min-w-0 items-start gap-3">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset ${
              store.isActive
                ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                : "bg-slate-100 text-slate-600 ring-slate-200"
            }`}
          >
            <Store aria-hidden="true" className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-base font-semibold text-slate-900">
                {store.name}
              </h2>
              <span
                className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${STATUS_STYLE[store.status]}`}
              >
                {STATUS_LABEL[store.status]}
              </span>
              {store.isActive && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/15">
                  <Check aria-hidden="true" className="h-3 w-3" />
                  Ativa
                </span>
              )}
            </div>
            <p className="mt-0.5 truncate text-sm text-slate-500">
              {store.description || store.slug}
            </p>
          </div>
        </div>

        {store.status === "APPROVED" && (
          <Link
            href={`/stores/${encodeURIComponent(store.slug)}`}
            className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-300"
          >
            Ver loja pública
            <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>

      {store.rejectionReason && (
        <div
          role="alert"
          className="mx-4 mb-3 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700 sm:mx-5"
        >
          <CircleAlert aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            <span className="font-semibold">Motivo da rejeição:</span>{" "}
            {store.rejectionReason}
          </span>
        </div>
      )}

      {(action || mutation.isError) && (
        <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 px-4 py-3 sm:px-5">
          {action && (
            <button
              type="button"
              onClick={() => mutation.mutate(action)}
              disabled={mutation.isPending}
              aria-busy={mutation.isPending}
              className={`inline-flex h-9 items-center gap-2 rounded-lg px-3 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 disabled:cursor-wait disabled:opacity-60 ${
                action === "deactivate"
                  ? "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 focus-visible:ring-slate-300"
                  : "bg-indigo-600 text-white hover:bg-indigo-700 focus-visible:ring-indigo-300"
              }`}
            >
              {mutation.isPending ? (
                <Loader2
                  aria-hidden="true"
                  className="h-3.5 w-3.5 animate-spin"
                />
              ) : action === "submit" ? (
                <Send aria-hidden="true" className="h-3.5 w-3.5" />
              ) : action === "activate" ? (
                <Check aria-hidden="true" className="h-3.5 w-3.5" />
              ) : (
                <X aria-hidden="true" className="h-3.5 w-3.5" />
              )}
              {mutation.isPending ? "Atualizando..." : actionLabel}
            </button>
          )}
          {mutation.isError && (
            <span className="text-sm text-rose-700">
              {getErrorMessage(mutation.error)}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                                Dashboard                                   */
/* -------------------------------------------------------------------------- */

export function SellerDashboard() {
  const queryClient = useQueryClient();
  const [additionalReason, setAdditionalReason] = useState("");
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryDescription, setNewCategoryDescription] = useState("");
  const [storeNameChange, setStoreNameChange] = useState("");
  const [storeDescriptionChange, setStoreDescriptionChange] = useState("");
  const [showProductForm, setShowProductForm] = useState(false);
  const [showStoreApplication, setShowStoreApplication] = useState(false);

  const storesQuery = useQuery({
    queryKey: ["my-stores"],
    queryFn: getMyStores,
  });
  const requestsQuery = useQuery({
    queryKey: ["my-additional-store-requests"],
    queryFn: getMyAdditionalStoreRequests,
    enabled: storesQuery.isSuccess,
  });
  const stores = useMemo(() => storesQuery.data ?? [], [storesQuery.data]);
  const activeStore = stores.find((store) => store.isActive) ?? null;
  const allowedAdditionalDraft =
    requestsQuery.data?.some((request) => request.status === "APPROVED") ??
    false;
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
      await queryClient.invalidateQueries({
        queryKey: ["my-additional-store-requests"],
      });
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
      await queryClient.invalidateQueries({
        queryKey: ["store-change-requests", activeStore?.id],
      });
    },
  });

  const canCreateStore = stores.length === 0 || allowedAdditionalDraft;
  const sortedOrders = useMemo(
    () =>
      [...(ordersQuery.data ?? [])].sort(
        (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt),
      ),
    [ordersQuery.data],
  );

  const summaryMetrics = [
    {
      label: "Produtos",
      icon: Boxes,
      value:
        summaryQuery.data?.productsCount ??
        (summaryQuery.isPending ? "..." : "—"),
      tone: "bg-indigo-50 text-indigo-600",
    },
    {
      label: "Pedidos",
      icon: ShoppingBag,
      value:
        summaryQuery.data?.ordersCount ??
        (summaryQuery.isPending ? "..." : "—"),
      tone: "bg-slate-100 text-slate-600",
    },
    {
      label: "Vendas concluídas",
      icon: BarChart3,
      value:
        summaryQuery.data?.salesCount ?? (summaryQuery.isPending ? "..." : "—"),
      tone: "bg-emerald-50 text-emerald-600",
    },
    {
      label: "Receita",
      icon: DollarSign,
      value: summaryQuery.data
        ? formatBRL(summaryQuery.data.revenueCents)
        : summaryQuery.isPending
          ? "..."
          : "—",
      tone: "bg-violet-50 text-violet-600",
    },
  ];

  return (
    <section className="min-h-full bg-slate-50">
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        {/* Header */}
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              <Store aria-hidden="true" className="h-4 w-4" />
              Painel do vendedor
            </p>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Minhas lojas
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-600">
              Acompanhe a análise, publique produtos e consulte suas vendas.
            </p>
          </div>
          <Link
            href="/"
            className="text-sm font-semibold text-indigo-600 hover:text-indigo-800 focus:outline-none focus-visible:underline"
          >
            Voltar ao catálogo
          </Link>
        </header>

        {storesQuery.isError ? (
          <ErrorBanner error={storesQuery.error} />
        ) : storesQuery.isPending ? (
          <Card className="p-4 sm:p-5">
            <div role="status" className="space-y-3">
              <span className="sr-only">Carregando suas lojas...</span>
              {[0, 1].map((i) => (
                <div
                  key={i}
                  className="flex animate-pulse items-center gap-3 rounded-lg border border-slate-100 p-4"
                >
                  <div className="h-10 w-10 rounded-lg bg-slate-100" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-1/3 rounded bg-slate-100" />
                    <div className="h-3 w-1/2 rounded bg-slate-100" />
                  </div>
                </div>
              ))}
            </div>
          </Card>
        ) : (
          <>
            {/* Stores */}
            {stores.length > 0 && (
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Suas lojas
                  </h2>
                  <span className="text-xs text-slate-500">
                    {stores.length} {stores.length === 1 ? "loja" : "lojas"}
                  </span>
                </div>
                <div className="space-y-3">
                  {stores.map((store) => (
                    <StoreStatusCard
                      key={store.id}
                      store={store}
                      onRefresh={() => {
                        void queryClient.invalidateQueries({
                          queryKey: ["my-stores"],
                        });
                      }}
                    />
                  ))}
                </div>
              </section>
            )}

            {/* New store application */}
            {canCreateStore && (
              <>
                {stores.length > 0 && !showStoreApplication ? (
                  <button
                    type="button"
                    onClick={() => setShowStoreApplication(true)}
                    className="inline-flex h-10 items-center gap-2 rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white transition hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"
                  >
                    <Plus aria-hidden="true" className="h-4 w-4" />
                    Solicitar nova loja
                  </button>
                ) : (
                  <StoreApplicationForm
                    onCreated={() => {
                      setShowStoreApplication(false);
                      void queryClient.invalidateQueries({
                        queryKey: ["my-stores"],
                      });
                    }}
                  />
                )}
              </>
            )}

            {/* Additional store request */}
            {stores.length > 0 && (
              <Card className="p-4 sm:p-5">
                <SectionHeader
                  icon={Plus}
                  title="Solicitar outra loja"
                  description="Lojas adicionais precisam de aprovação administrativa."
                />
                <form
                  className="mt-4 flex flex-col gap-3 sm:flex-row"
                  onSubmit={(event) => {
                    event.preventDefault();
                    requestMutation.mutate(additionalReason);
                  }}
                >
                  <textarea
                    value={additionalReason}
                    onChange={(event) =>
                      setAdditionalReason(event.target.value)
                    }
                    required
                    minLength={10}
                    maxLength={500}
                    rows={2}
                    placeholder="Explique por que você precisa de outra loja (10 a 500 caracteres)."
                    className="min-h-20 flex-1 rounded-lg border border-slate-200 p-3 text-sm text-slate-800 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                  />
                  <button
                    type="submit"
                    disabled={requestMutation.isPending}
                    aria-busy={requestMutation.isPending}
                    className="inline-flex h-10 shrink-0 items-center gap-2 self-start rounded-lg border border-indigo-200 px-4 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 disabled:cursor-wait disabled:opacity-60"
                  >
                    {requestMutation.isPending ? (
                      <Loader2
                        aria-hidden="true"
                        className="h-4 w-4 animate-spin"
                      />
                    ) : (
                      <Send aria-hidden="true" className="h-4 w-4" />
                    )}
                    {requestMutation.isPending
                      ? "Enviando..."
                      : "Enviar pedido"}
                  </button>
                </form>
                {requestMutation.isError && (
                  <div className="mt-3">
                    <ErrorBanner error={requestMutation.error} />
                  </div>
                )}
                {requestsQuery.data?.length ? (
                  <ul className="mt-3 space-y-1.5 border-t border-slate-100 pt-3">
                    {requestsQuery.data.map((request) => (
                      <li
                        key={request.id}
                        className="flex items-center gap-2 text-xs text-slate-500"
                      >
                        <Clock aria-hidden="true" className="h-3.5 w-3.5" />
                        <span>{formatDate(request.createdAt)}</span>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 font-medium text-slate-600">
                          {request.status}
                        </span>
                        {request.reviewReason && (
                          <span className="text-slate-600">
                            — {request.reviewReason}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </Card>
            )}

            {requestsQuery.isError && (
              <ErrorBanner error={requestsQuery.error} />
            )}

            {activeStore && (
              <>
                {/* Summary */}
                <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {summaryMetrics.map(({ label, icon: Icon, value, tone }) => (
                    <div
                      key={label}
                      className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm"
                    >
                      <div className="flex items-center gap-2">
                        <div
                          className={`flex h-7 w-7 items-center justify-center rounded-md ${tone}`}
                        >
                          <Icon aria-hidden="true" className="h-4 w-4" />
                        </div>
                        <p className="text-xs font-medium text-slate-500">
                          {label}
                        </p>
                      </div>
                      <p className="mt-2 text-2xl font-semibold tabular-nums text-slate-900">
                        {value}
                      </p>
                    </div>
                  ))}
                </section>
                {summaryQuery.isError && (
                  <ErrorBanner error={summaryQuery.error} />
                )}

                {/* Products */}
                <Card className="p-4 sm:p-5">
                  <SectionHeader
                    icon={Boxes}
                    title="Produtos da loja ativa"
                    description={activeStore.name}
                    action={
                      <button
                        type="button"
                        onClick={() => setShowProductForm((value) => !value)}
                        className="inline-flex h-9 items-center gap-2 rounded-lg bg-indigo-600 px-3 text-xs font-semibold text-white transition hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"
                      >
                        {showProductForm ? (
                          <X aria-hidden="true" className="h-3.5 w-3.5" />
                        ) : (
                          <Plus aria-hidden="true" className="h-3.5 w-3.5" />
                        )}
                        {showProductForm ? "Fechar" : "Novo produto"}
                      </button>
                    }
                  />
                  {showProductForm && (
                    <div className="mt-4 rounded-lg bg-slate-950 p-4 sm:p-6">
                      <CreateProductForm
                        storeId={activeStore.id}
                        invalidateQueryKey={["seller-products", activeStore.id]}
                        onCancel={() => setShowProductForm(false)}
                        onSuccess={() => setShowProductForm(false)}
                      />
                    </div>
                  )}
                  {productsQuery.isError ? (
                    <p className="mt-3 text-sm text-rose-700">
                      {getErrorMessage(productsQuery.error)}
                    </p>
                  ) : productsQuery.isPending ? (
                    <p role="status" className="mt-3 text-sm text-slate-500">
                      Carregando produtos...
                    </p>
                  ) : productsQuery.data?.length ? (
                    <ul className="mt-3 divide-y divide-slate-100">
                      {productsQuery.data.map((product) => (
                        <li
                          key={product.id}
                          className="flex flex-wrap items-center justify-between gap-3 py-3"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-medium text-slate-800">
                              {product.name}
                            </p>
                            <p className="text-xs text-slate-500">
                              {product.category?.name ?? "Sem categoria"} ·{" "}
                              {product.salesCount} vendas ·{" "}
                              {product.reviewsCount} avaliações
                            </p>
                          </div>
                          <span className="shrink-0 text-sm font-semibold tabular-nums text-slate-800">
                            {formatBRL(product.priceCents)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-3 text-sm text-slate-500">
                      Ainda não há produtos nesta loja.
                    </p>
                  )}
                </Card>

                {/* Categories */}
                <CategoryCreator
                  name={newCategoryName}
                  description={newCategoryDescription}
                  isPending={categoryMutation.isPending}
                  error={
                    categoryMutation.isError ? categoryMutation.error : null
                  }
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

                {/* Store changes */}
                <Card className="p-4 sm:p-5">
                  <SectionHeader
                    icon={Settings2}
                    title="Alterações da loja"
                    description="Mudanças após aprovação passam por análise antes de serem aplicadas."
                  />
                  <form
                    className="mt-4 grid gap-3 sm:grid-cols-2"
                    onSubmit={(event) => {
                      event.preventDefault();
                      const changes: {
                        name?: string;
                        description?: string;
                      } = {};
                      if (storeNameChange.trim())
                        changes.name = storeNameChange.trim();
                      if (storeDescriptionChange.trim())
                        changes.description = storeDescriptionChange.trim();
                      if (Object.keys(changes).length > 0)
                        storeChangeMutation.mutate(changes);
                    }}
                  >
                    <input
                      value={storeNameChange}
                      onChange={(event) =>
                        setStoreNameChange(event.target.value)
                      }
                      maxLength={80}
                      placeholder="Novo nome público (opcional)"
                      className="h-10 rounded-lg border border-slate-200 px-3 text-sm outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                    />
                    <input
                      value={storeDescriptionChange}
                      onChange={(event) =>
                        setStoreDescriptionChange(event.target.value)
                      }
                      maxLength={1000}
                      placeholder="Nova descrição (opcional)"
                      className="h-10 rounded-lg border border-slate-200 px-3 text-sm outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                    />
                    <button
                      type="submit"
                      disabled={
                        storeChangeMutation.isPending ||
                        (!storeNameChange.trim() &&
                          !storeDescriptionChange.trim())
                      }
                      aria-busy={storeChangeMutation.isPending}
                      className="inline-flex h-10 w-fit items-center gap-2 rounded-lg border border-indigo-200 px-4 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 disabled:opacity-50 sm:col-span-2"
                    >
                      {storeChangeMutation.isPending ? (
                        <Loader2
                          aria-hidden="true"
                          className="h-4 w-4 animate-spin"
                        />
                      ) : (
                        <Send aria-hidden="true" className="h-4 w-4" />
                      )}
                      {storeChangeMutation.isPending
                        ? "Enviando..."
                        : "Solicitar alteração"}
                    </button>
                  </form>
                  {storeChangeMutation.isError && (
                    <div className="mt-3">
                      <ErrorBanner error={storeChangeMutation.error} />
                    </div>
                  )}
                  <div className="mt-4 grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
                    <div>
                      <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-800">
                        <Clock
                          aria-hidden="true"
                          className="h-4 w-4 text-slate-500"
                        />
                        Solicitações
                      </h3>
                      {changeRequestsQuery.isError ? (
                        <p className="mt-2 text-xs text-rose-700">
                          {getErrorMessage(changeRequestsQuery.error)}
                        </p>
                      ) : changeRequestsQuery.isPending ? (
                        <p className="mt-2 text-xs text-slate-500">
                          Carregando solicitações...
                        </p>
                      ) : changeRequestsQuery.data?.length ? (
                        <ul className="mt-2 space-y-1.5 text-xs text-slate-500">
                          {changeRequestsQuery.data.map((request) => (
                            <li
                              key={request.id}
                              className="flex items-center gap-2"
                            >
                              <span className="rounded-full bg-slate-100 px-2 py-0.5 font-medium text-slate-600">
                                {request.status}
                              </span>
                              <span>{formatDate(request.createdAt)}</span>
                              {request.reviewReason && (
                                <span>— {request.reviewReason}</span>
                              )}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-2 text-xs text-slate-500">
                          Nenhuma alteração solicitada.
                        </p>
                      )}
                    </div>
                    <div>
                      <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-800">
                        <Clock
                          aria-hidden="true"
                          className="h-4 w-4 text-slate-500"
                        />
                        Histórico da loja
                      </h3>
                      {auditQuery.isError ? (
                        <p className="mt-2 text-xs text-rose-700">
                          {getErrorMessage(auditQuery.error)}
                        </p>
                      ) : auditQuery.isPending ? (
                        <p className="mt-2 text-xs text-slate-500">
                          Carregando histórico...
                        </p>
                      ) : auditQuery.data?.length ? (
                        <ul className="mt-2 space-y-1.5 text-xs text-slate-500">
                          {auditQuery.data.slice(0, 5).map((entry) => (
                            <li key={entry.id}>
                              {entry.action} · {formatDate(entry.createdAt)}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-2 text-xs text-slate-500">
                          Nenhum evento registrado.
                        </p>
                      )}
                    </div>
                  </div>
                </Card>

                {/* Orders */}
                <Card className="p-4 sm:p-5">
                  <SectionHeader
                    icon={ShoppingBag}
                    title="Pedidos recentes"
                    description="Últimos 10 pedidos da loja ativa."
                  />
                  {ordersQuery.isError ? (
                    <p className="mt-3 text-sm text-rose-700">
                      {getErrorMessage(ordersQuery.error)}
                    </p>
                  ) : ordersQuery.isPending ? (
                    <p role="status" className="mt-3 text-sm text-slate-500">
                      Carregando pedidos...
                    </p>
                  ) : sortedOrders.length ? (
                    <div className="mt-3 -mx-4 overflow-x-auto sm:-mx-5">
                      <table className="w-full min-w-160 text-left text-sm">
                        <thead className="text-[11px] uppercase tracking-wide text-slate-500">
                          <tr className="border-b border-slate-100">
                            <th className="px-4 py-2 font-semibold sm:px-5">
                              Produto
                            </th>
                            <th className="py-2 font-semibold">Cliente</th>
                            <th className="py-2 font-semibold">Status</th>
                            <th className="py-2 font-semibold">Valor</th>
                            <th className="px-4 py-2 font-semibold sm:px-5">
                              Data
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {sortedOrders.slice(0, 10).map((order) => (
                            <tr key={order.id}>
                              <td className="px-4 py-3 font-medium text-slate-800 sm:px-5">
                                {order.product.name}
                              </td>
                              <td className="py-3 text-slate-600">
                                {order.customerName}
                              </td>
                              <td className="py-3">
                                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
                                  {order.status}
                                </span>
                              </td>
                              <td className="py-3 tabular-nums text-slate-600">
                                {formatBRL(order.totalCents)}
                              </td>
                              <td className="px-4 py-3 text-slate-500 sm:px-5">
                                {formatDate(order.createdAt)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="mt-3 text-sm text-slate-500">
                      Nenhum pedido registrado.
                    </p>
                  )}
                </Card>
              </>
            )}
          </>
        )}
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*                               Category creator                             */
/* -------------------------------------------------------------------------- */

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
    <Card className="p-4 sm:p-5">
      <SectionHeader
        icon={Tag}
        title="Categorias de produtos"
        description={
          categoriesQuery.isError
            ? "Não foi possível carregar as categorias."
            : categoriesQuery.isPending
              ? "Carregando categorias..."
              : categoriesQuery.data
                  ?.map((category) => category.name)
                  .join(" · ") || "Nenhuma categoria cadastrada"
        }
      />
      <form
        className="mt-4 grid gap-3 sm:grid-cols-[1fr_2fr_auto]"
        onSubmit={onSubmit}
      >
        <input
          value={name}
          onChange={(event) => onNameChange(event.target.value)}
          required
          maxLength={80}
          placeholder="Nova categoria"
          className="h-10 rounded-lg border border-slate-200 px-3 text-sm outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
        />
        <input
          value={description}
          onChange={(event) => onDescriptionChange(event.target.value)}
          maxLength={500}
          placeholder="Descrição opcional"
          className="h-10 rounded-lg border border-slate-200 px-3 text-sm outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
        />
        <button
          type="submit"
          disabled={isPending}
          aria-busy={isPending}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-indigo-200 px-4 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 disabled:cursor-wait disabled:opacity-60"
        >
          {isPending ? (
            <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
          ) : (
            <Plus aria-hidden="true" className="h-4 w-4" />
          )}
          {isPending ? "Criando..." : "Criar categoria"}
        </button>
      </form>
      {error !== null && (
        <div className="mt-3">
          <ErrorBanner error={error} />
        </div>
      )}
    </Card>
  );
}
