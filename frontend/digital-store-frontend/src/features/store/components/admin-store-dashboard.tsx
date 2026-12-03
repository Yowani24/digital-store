"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CircleAlert, Eye, ShieldCheck } from "lucide-react";
import { HttpError } from "@/lib/http";
import { formatDate } from "@/lib/format";
import type {
  AdminAdditionalStoreRequest,
  AdminChangeRequest,
  AdminStoreQueueItem,
} from "@/service/store/store-interface";
import {
  approveStore,
  getAdminAdditionalStoreQueue,
  getAdminChangeDetails,
  getAdminChangeQueue,
  getAdminStoreDetails,
  getAdminStoreReviewQueue,
  reinstateStore,
  rejectStore,
  reviewAdditionalStoreRequest,
  reviewStoreChangeRequest,
  suspendStore,
} from "@/service/store/store-service";

function message(error: unknown) {
  if (error instanceof HttpError && error.status === 401) {
    return "A autenticação ainda não foi integrada.";
  }
  if (error instanceof HttpError && error.status === 403) {
    return "Acesso restrito a administradores.";
  }
  return error instanceof Error ? error.message : "Não foi possível concluir a operação.";
}

function ErrorNotice({ error }: { error: unknown }) {
  return (
    <p role="alert" className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
      <CircleAlert aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
      {message(error)}
    </p>
  );
}

function ReviewStoreCard({
  store,
  onSelect,
}: {
  store: AdminStoreQueueItem;
  onSelect: () => void;
}) {
  const queryClient = useQueryClient();
  const [reason, setReason] = useState("");
  const mutation = useMutation({
    mutationFn: (approve: boolean) =>
      approve ? approveStore(store.id) : rejectStore(store.id, reason.trim()),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["admin-store-review-queue"] });
    },
  });

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold text-slate-900">{store.name}</h3>
          <p className="mt-1 text-xs text-slate-500">
            {store.legalName} · {store.owner.name} · {store.owner.email}
          </p>
          <p className="mt-1 text-xs text-slate-500">Criada {formatDate(store.createdAt)}</p>
        </div>
        <button type="button" onClick={onSelect} className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-800">
          <Eye aria-hidden="true" className="h-4 w-4" /> Conferir dados
        </button>
      </div>
      <label className="mt-3 block text-xs font-medium text-slate-600">
        Motivo da rejeição (obrigatório para rejeitar)
        <textarea value={reason} onChange={(event) => setReason(event.target.value)} minLength={3} maxLength={1000} rows={2} className="mt-1 w-full rounded-lg border border-slate-200 p-2 text-sm" />
      </label>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" disabled={mutation.isPending} onClick={() => mutation.mutate(true)} className="h-9 rounded-lg bg-emerald-600 px-3 text-sm font-semibold text-white disabled:opacity-60">Aprovar</button>
        <button type="button" disabled={mutation.isPending || reason.trim().length < 3} onClick={() => mutation.mutate(false)} className="h-9 rounded-lg border border-rose-200 px-3 text-sm font-semibold text-rose-700 disabled:opacity-50">Rejeitar</button>
      </div>
      {mutation.isError && <p className="mt-3 text-sm text-rose-700">{message(mutation.error)}</p>}
    </article>
  );
}

function AdditionalRequestCard({ request }: { request: AdminAdditionalStoreRequest }) {
  const queryClient = useQueryClient();
  const [reason, setReason] = useState("");
  const mutation = useMutation({
    mutationFn: (approve: boolean) =>
      reviewAdditionalStoreRequest(request.id, approve, reason.trim()),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["admin-additional-store-queue"] });
    },
  });
  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4">
      <p className="font-semibold text-slate-900">{request.user.name}</p>
      <p className="text-xs text-slate-500">{request.user.email} · {formatDate(request.createdAt)}</p>
      <p className="mt-3 whitespace-pre-line text-sm text-slate-700">{request.reason}</p>
      <label className="mt-3 block text-xs font-medium text-slate-600">
        Justificativa da decisão
        <input value={reason} onChange={(event) => setReason(event.target.value)} minLength={3} maxLength={1000} className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm" />
      </label>
      <div className="mt-3 flex gap-2">
        <button type="button" disabled={mutation.isPending || reason.trim().length < 3} onClick={() => mutation.mutate(true)} className="h-9 rounded-lg bg-emerald-600 px-3 text-sm font-semibold text-white disabled:opacity-50">Aprovar</button>
        <button type="button" disabled={mutation.isPending || reason.trim().length < 3} onClick={() => mutation.mutate(false)} className="h-9 rounded-lg border border-rose-200 px-3 text-sm font-semibold text-rose-700 disabled:opacity-50">Rejeitar</button>
      </div>
      {mutation.isError && <p className="mt-3 text-sm text-rose-700">{message(mutation.error)}</p>}
    </article>
  );
}

function ChangeRequestCard({ request }: { request: AdminChangeRequest }) {
  const queryClient = useQueryClient();
  const [reason, setReason] = useState("");
  const detailsQuery = useQuery({
    queryKey: ["admin-store-change-details", request.id],
    queryFn: () => getAdminChangeDetails(request.id),
  });
  const mutation = useMutation({
    mutationFn: (approve: boolean) =>
      reviewStoreChangeRequest(request.id, approve, reason.trim()),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["admin-store-change-queue"] });
    },
  });

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4">
      <p className="font-semibold text-slate-900">{request.store.name}</p>
      <p className="text-xs text-slate-500">/{request.store.slug} · {formatDate(request.createdAt)}</p>
      {detailsQuery.isError ? (
        <p className="mt-3 text-sm text-rose-700">{message(detailsQuery.error)}</p>
      ) : detailsQuery.data ? (
        <pre className="mt-3 max-h-48 overflow-auto rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
          {JSON.stringify(detailsQuery.data.proposedChanges, null, 2)}
        </pre>
      ) : (
        <p className="mt-3 text-xs text-slate-500">Carregando alterações solicitadas...</p>
      )}
      <label className="mt-3 block text-xs font-medium text-slate-600">
        Justificativa da decisão
        <input value={reason} onChange={(event) => setReason(event.target.value)} minLength={3} maxLength={1000} className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm" />
      </label>
      <div className="mt-3 flex gap-2">
        <button type="button" disabled={mutation.isPending || reason.trim().length < 3} onClick={() => mutation.mutate(true)} className="h-9 rounded-lg bg-emerald-600 px-3 text-sm font-semibold text-white disabled:opacity-50">Aprovar</button>
        <button type="button" disabled={mutation.isPending || reason.trim().length < 3} onClick={() => mutation.mutate(false)} className="h-9 rounded-lg border border-rose-200 px-3 text-sm font-semibold text-rose-700 disabled:opacity-50">Rejeitar</button>
      </div>
      {mutation.isError && <p className="mt-3 text-sm text-rose-700">{message(mutation.error)}</p>}
    </article>
  );
}

function StoreDetailsPanel({ storeId }: { storeId: string }) {
  const queryClient = useQueryClient();
  const [reason, setReason] = useState("");
  const detailsQuery = useQuery({
    queryKey: ["admin-store-details", storeId],
    queryFn: () => getAdminStoreDetails(storeId),
  });
  const mutation = useMutation({
    mutationFn: (action: "suspend" | "reinstate") =>
      action === "suspend" ? suspendStore(storeId, reason.trim()) : reinstateStore(storeId),
    onSuccess: async () => {
      setReason("");
      await queryClient.invalidateQueries({ queryKey: ["admin-store-details", storeId] });
      await queryClient.invalidateQueries({ queryKey: ["admin-store-review-queue"] });
    },
  });
  const store = detailsQuery.data;

  return (
    <aside className="rounded-2xl border border-indigo-200 bg-white p-5 shadow-sm">
      <div className="flex items-center gap-2">
        <ShieldCheck aria-hidden="true" className="h-5 w-5 text-indigo-600" />
        <h2 className="font-semibold text-slate-900">Dados para análise</h2>
      </div>
      {detailsQuery.isError ? (
        <div className="mt-4"><ErrorNotice error={detailsQuery.error} /></div>
      ) : detailsQuery.isPending ? (
        <p className="mt-4 text-sm text-slate-500">Carregando dados protegidos...</p>
      ) : store ? (
        <>
          <dl className="mt-4 space-y-3 text-sm">
            <div><dt className="text-xs text-slate-500">Loja / titular</dt><dd className="font-medium text-slate-800">{store.name} · {store.legalName}</dd></div>
            <div><dt className="text-xs text-slate-500">Documento</dt><dd className="font-medium text-slate-800">{store.document ?? "Dados legados indisponíveis"}</dd></div>
            <div><dt className="text-xs text-slate-500">Endereço</dt><dd className="font-medium text-slate-800">{store.address ? `${store.address.street}, ${store.address.number} — ${store.address.city}/${store.address.state}` : "Não disponível"}</dd></div>
            <div><dt className="text-xs text-slate-500">Repasse</dt><dd className="break-all font-medium text-slate-800">{store.payout ? `${store.payout.holderName} · ${store.payout.keyType} · ${store.payout.key}` : "Não disponível"}</dd></div>
          </dl>
          {store.status === "APPROVED" && (
            <div className="mt-5 border-t border-slate-100 pt-4">
              <label className="block text-xs font-medium text-slate-600">
                Motivo da suspensão
                <input value={reason} onChange={(event) => setReason(event.target.value)} minLength={3} maxLength={1000} className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm" />
              </label>
              <button type="button" disabled={mutation.isPending || reason.trim().length < 3} onClick={() => mutation.mutate("suspend")} className="mt-3 h-9 rounded-lg border border-rose-200 px-3 text-sm font-semibold text-rose-700 disabled:opacity-50">
                Suspender loja
              </button>
            </div>
          )}
          {store.status === "SUSPENDED" && (
            <button type="button" disabled={mutation.isPending} onClick={() => mutation.mutate("reinstate")} className="mt-5 h-9 rounded-lg bg-indigo-600 px-3 text-sm font-semibold text-white disabled:opacity-50">
              Reativar aprovação
            </button>
          )}
          {mutation.isError && <p className="mt-3 text-sm text-rose-700">{message(mutation.error)}</p>}
        </>
      ) : null}
    </aside>
  );
}

export function AdminStoreDashboard() {
  const [selectedStoreId, setSelectedStoreId] = useState<string | null>(null);
  const reviewsQuery = useQuery({
    queryKey: ["admin-store-review-queue"],
    queryFn: getAdminStoreReviewQueue,
  });
  const additionalQuery = useQuery({
    queryKey: ["admin-additional-store-queue"],
    queryFn: getAdminAdditionalStoreQueue,
  });
  const changesQuery = useQuery({
    queryKey: ["admin-store-change-queue"],
    queryFn: getAdminChangeQueue,
  });
  return (
    <section className="min-h-full bg-slate-50">
      <div className="mx-auto max-w-6xl space-y-7 px-4 py-8 sm:px-6 lg:px-8">
        <header>
          <p className="text-sm font-medium text-indigo-600">Administração</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">Revisão de lojas</h1>
          <p className="mt-2 text-sm text-slate-500">Analise cadastros, solicitações de lojas adicionais e alterações de dados.</p>
        </header>
        {selectedStoreId && (
          <StoreDetailsPanel storeId={selectedStoreId} />
        )}
        <section>
          <h2 className="mb-3 text-lg font-semibold text-slate-900">Lojas aguardando análise</h2>
          {reviewsQuery.isError ? <ErrorNotice error={reviewsQuery.error} /> :
            reviewsQuery.isPending ? <p className="text-sm text-slate-500">Carregando fila...</p> :
            reviewsQuery.data?.length ? (
              <div className="space-y-3">
                {reviewsQuery.data.map((store) => (
                  <ReviewStoreCard
                    key={store.id}
                    store={store}
                    onSelect={() => setSelectedStoreId(store.id)}
                  />
                ))}
              </div>
            ) : <p className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-500">Nenhuma loja aguardando análise.</p>}
        </section>
        <section>
          <h2 className="mb-3 text-lg font-semibold text-slate-900">Solicitações de lojas adicionais</h2>
          {additionalQuery.isError ? <ErrorNotice error={additionalQuery.error} /> :
            additionalQuery.isPending ? <p className="text-sm text-slate-500">Carregando fila...</p> :
            additionalQuery.data?.length ? (
              <div className="space-y-3">
                {additionalQuery.data.map((request) => <AdditionalRequestCard key={request.id} request={request} />)}
              </div>
            ) : <p className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-500">Nenhuma solicitação pendente.</p>}
        </section>
        <section>
          <h2 className="mb-3 text-lg font-semibold text-slate-900">Alterações aguardando análise</h2>
          {changesQuery.isError ? <ErrorNotice error={changesQuery.error} /> :
            changesQuery.isPending ? <p className="text-sm text-slate-500">Carregando fila...</p> :
            changesQuery.data?.length ? (
              <div className="space-y-3">
                {changesQuery.data.map((request) => <ChangeRequestCard key={request.id} request={request} />)}
              </div>
            ) : <p className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-500">Nenhuma alteração pendente.</p>}
        </section>
      </div>
    </section>
  );
}
