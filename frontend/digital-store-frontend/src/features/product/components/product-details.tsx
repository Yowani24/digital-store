"use client";

import React, { useEffect } from "react";
import { notFound, useParams, useRouter } from "next/navigation";
import {
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { parseAsString, parseAsStringLiteral, useQueryState } from "nuqs";
import {
  ArrowLeft,
  ArrowUpRight,
  Box,
  Calendar,
  CheckCircle2,
  CreditCard,
  Download,
  FileArchive,
  Loader2,
  ShieldCheck,
  Trash,
  type LucideIcon,
} from "lucide-react";
import type { ProductInterface } from "@/service/product/product-interface";
import {
  createOrderFn,
  type CreateOrderInput,
} from "@/service/order/order-service";
import { createCheckout } from "@/service/payment/payment-service";
import { fetchProductById } from "../queries";
import { formatBRL, formatDate } from "@/lib/format";
import Link from "next/link";
import { deleteProduct } from "@/service/product/product-service";

/* --------------------------------- Tipos ---------------------------------- */

export interface CreatedOrder {
  id: string;
  status?: string;
  totalCents?: number;
}

export const PRODUCT_TABS = ["details", "order", "success"] as const;
export type ProductTab = (typeof PRODUCT_TABS)[number];

/* ------------------------------- Constantes ------------------------------- */

// TODO: trocar pelos dados reais do comprador (formulário ou usuário logado).
const MOCK_BUYER = {
  customerName: "João da Costa",
  customerEmail: "joao.teste@gmail.com",
} as const;

const ORDER_STATUS_LABEL: Record<string, string> = {
  PENDING: "Aguardando pagamento",
  PAID: "Pago",
  CANCELLED: "Cancelado",
  EXPIRED: "Expirado",
};

const GRADIENT_TEXT_STYLE: React.CSSProperties = {
  backgroundImage:
    "linear-gradient(90deg, #ffffff 0%, #c4b5fd 55%, #67e8f9 100%)",
};

const GRADIENT_BUTTON_STYLE: React.CSSProperties = {
  backgroundImage:
    "linear-gradient(90deg, #4f46e5 0%, #7c3aed 50%, #06b6d4 100%)",
};

/* -------------------------------- Helpers --------------------------------- */

const getFileFormat = (filePath: string): string => {
  const extension = filePath.includes(".") ? filePath.split(".").pop() : "";
  return extension ? extension.toUpperCase() : "Arquivo digital";
};

const getErrorMessage = (error: unknown, fallback: string): string =>
  error instanceof Error ? error.message : fallback;

/* ---------------------------- Componentes de UI ---------------------------- */

const InfoCard: React.FC<{
  icon: LucideIcon;
  iconClassName: string;
  title: string;
  children: React.ReactNode;
}> = ({ icon: Icon, iconClassName, title, children }) => (
  <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-3.5">
    <Icon className={`h-4 w-4 shrink-0 ${iconClassName}`} />
    <div className="min-w-0 text-xs">
      <p className="font-semibold text-white">{title}</p>
      <p className="truncate text-slate-400">{children}</p>
    </div>
  </div>
);

const GradientTitle: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => (
  <h1
    className="wrap-break-word bg-clip-text text-2xl font-extrabold tracking-tight text-transparent sm:text-3xl"
    style={GRADIENT_TEXT_STYLE}
  >
    {children}
  </h1>
);

const GradientButton: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement>
> = ({ children, className = "", ...props }) => (
  <button
    type="button"
    style={GRADIENT_BUTTON_STYLE}
    className={`inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl px-6 text-sm font-bold text-white shadow-lg shadow-indigo-600/30 transition-all hover:opacity-95 disabled:pointer-events-none disabled:opacity-40 ${className}`}
    {...props}
  >
    {children}
  </button>
);

/* --------------------------- Visão: pedido criado -------------------------- */

const OrderCreatedView: React.FC<{
  order: CreatedOrder;
  product: ProductInterface;
  isStartingPayment: boolean;
  errorMessage: string | null;
  onBackToDetails: () => void;
  onStartPayment: () => void;
}> = ({
  order,
  product,
  isStartingPayment,
  errorMessage,
  onBackToDetails,
  onStartPayment,
}) => (
  <div className="flex flex-1 flex-col justify-between gap-6">
    <div className="space-y-4">
      <div
        role="status"
        className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-300"
      >
        <CheckCircle2 className="h-4 w-4" />
        Pedido criado com sucesso
      </div>

      <div className="space-y-1.5">
        <GradientTitle>Pedido #{order.id} gerado</GradientTitle>
        <p className="text-sm leading-relaxed text-slate-300">
          Seu pedido de{" "}
          <span className="font-semibold text-white">{product.name}</span> foi
          registrado. Inicie o pagamento para concluir a compra.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
        <InfoCard
          icon={ShieldCheck}
          iconClassName="text-emerald-400"
          title="Status do pedido"
        >
          {ORDER_STATUS_LABEL[order.status ?? "PENDING"] ??
            order.status ??
            ORDER_STATUS_LABEL.PENDING}
        </InfoCard>

        <InfoCard
          icon={CreditCard}
          iconClassName="text-cyan-400"
          title="Valor total"
        >
          {formatBRL(order.totalCents ?? product.priceCents)}
        </InfoCard>
      </div>

      {errorMessage && (
        <p
          role="alert"
          className="rounded-xl border border-rose-400/25 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-300"
        >
          {errorMessage}
        </p>
      )}
    </div>

    <div className="flex flex-col gap-3 border-t border-white/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
      <button
        type="button"
        onClick={onBackToDetails}
        disabled={isStartingPayment}
        className="inline-flex h-11 cursor-pointer items-center justify-center rounded-xl border border-white/10 bg-white/5 px-4 text-xs font-semibold text-slate-300 transition-all hover:bg-white/10 hover:text-white disabled:pointer-events-none disabled:opacity-40"
      >
        Voltar aos detalhes
      </button>

      <GradientButton
        onClick={onStartPayment}
        disabled={isStartingPayment}
        aria-busy={isStartingPayment}
      >
        {isStartingPayment ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Redirecionando para o pagamento...</span>
          </>
        ) : (
          <>
            <CreditCard className="h-4 w-4" />
            <span>Iniciar pagamento</span>
            <ArrowUpRight className="h-4 w-4" />
          </>
        )}
      </GradientButton>
    </div>
  </div>
);

/* ------------------ Visão: pagamento confirmado (placeholder) -------------- */

const PaymentSuccessView: React.FC = () => (
  <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
    <CheckCircle2 className="h-10 w-10 text-emerald-400" />
    <GradientTitle>Pagamento confirmado</GradientTitle>
  </div>
);

/* --------------------------- Visão: detalhes do produto -------------------- */

const ProductInfoView: React.FC<{
  product: ProductInterface;
  salesCount: number;
  isPending: boolean;
  errorMessage: string | null;
  onBuy: () => void;
}> = ({ product, salesCount, isPending, errorMessage, onBuy }) => (
  <>
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] font-bold tracking-wider ${
            product.active
              ? "border-emerald-400/30 bg-emerald-500/15 text-emerald-300"
              : "border-slate-500/30 bg-slate-500/15 text-slate-400"
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              product.active ? "animate-pulse bg-emerald-400" : "bg-slate-500"
            }`}
          />
          {product.active ? "Disponível" : "Indisponível"}
        </span>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-slate-300">
          {salesCount} {salesCount === 1 ? "vendido" : "vendidos"}
        </span>
      </div>

      <GradientTitle>{product.name}</GradientTitle>

      <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
        {product.description}
      </p>

      <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-2">
        <InfoCard
          icon={Download}
          iconClassName="text-cyan-400"
          title="Entrega digital"
        >
          Link assinado pós-pagamento
        </InfoCard>

        <InfoCard
          icon={ShieldCheck}
          iconClassName="text-emerald-400"
          title="Pagamento seguro"
        >
          Confirmação automática
        </InfoCard>

        <InfoCard
          icon={FileArchive}
          iconClassName="text-indigo-400"
          title="Formato"
        >
          {getFileFormat(product.filePath)}
        </InfoCard>

        <InfoCard
          icon={Calendar}
          iconClassName="text-violet-400"
          title="Publicado em"
        >
          {formatDate(product.createdAt)}
        </InfoCard>
      </div>

      {errorMessage && (
        <p
          role="alert"
          className="rounded-xl border border-rose-400/25 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-300"
        >
          {errorMessage}
        </p>
      )}
    </div>

    <div className="flex flex-col justify-between gap-4 border-t border-white/10 pt-5 sm:flex-row sm:items-center">
      <div>
        <span className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
          Investimento
        </span>
        <span className="text-2xl font-extrabold text-white sm:text-3xl">
          {formatBRL(product.priceCents)}
        </span>
      </div>

      <GradientButton
        disabled={!product.active || isPending}
        aria-busy={isPending}
        onClick={onBuy}
      >
        {isPending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Gerando pedido...</span>
          </>
        ) : (
          <>
            <span>Fazer pedido</span>
            <ArrowUpRight className="h-4 w-4" />
          </>
        )}
      </GradientButton>
    </div>
  </>
);

/* ------------------------------- Componente -------------------------------- */

export const ProductDetail: React.FC = () => {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const { data: product } = useSuspenseQuery(fetchProductById(id));

  const [tab, setTab] = useQueryState(
    "tab",
    parseAsStringLiteral(PRODUCT_TABS).withDefault("details"),
  );
  const [orderId, setOrderId] = useQueryState("order", parseAsString);

  const createOrder = useMutation({
    mutationFn: createOrderFn,
    onSuccess: (order) => {
      setOrderId(order.id);
      setTab("order");
    },
  });
  const checkout = useMutation({ mutationFn: createCheckout });
  const deleteMutation = useMutation({
    mutationFn: deleteProduct,
    onSuccess: () => {
      router.replace("/");
      queryClient.invalidateQueries({ queryKey: ["products"], exact: true });
    },
  });
  const { reset: resetCheckout } = checkout;

  useEffect(() => {
    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) resetCheckout();
    };
    window.addEventListener("pageshow", handlePageShow);
    return () => window.removeEventListener("pageshow", handlePageShow);
  }, [resetCheckout]);

  if (!product) notFound();

  const createdOrder: CreatedOrder | null =
    createOrder.data ?? (orderId ? { id: orderId } : null);

  const salesCount = (product.orders ?? []).filter(
    (order) => order.status === "PAID",
  ).length;

  const handleCreateOrder = () => {
    const input: CreateOrderInput = {
      productId: product.id,
      customerName: MOCK_BUYER.customerName,
      customerEmail: MOCK_BUYER.customerEmail,
      totalCents: product.priceCents,
    };
    createOrder.mutate(input);
  };

  const handleStartPayment = (targetOrderId: string) => {
    checkout.mutate(targetOrderId, {
      onSuccess: ({ url }) => window.location.assign(url),
    });
  };

  const handleBackToDetails = () => {
    createOrder.reset();
    checkout.reset();
    setOrderId(null);
    setTab("details");
  };

  const renderContent = () => {
    if (tab === "success") return <PaymentSuccessView />;

    if (tab === "order" && createdOrder) {
      return (
        <OrderCreatedView
          order={createdOrder}
          product={product}
          // isSuccess: mantém o botão travado durante o redirecionamento para o Stripe
          isStartingPayment={checkout.isPending || checkout.isSuccess}
          errorMessage={
            checkout.isError
              ? getErrorMessage(
                  checkout.error,
                  "Não foi possível iniciar o pagamento. Tente novamente.",
                )
              : null
          }
          onBackToDetails={handleBackToDetails}
          onStartPayment={() => handleStartPayment(createdOrder.id)}
        />
      );
    }

    return (
      <ProductInfoView
        product={product}
        salesCount={salesCount}
        isPending={createOrder.isPending}
        errorMessage={
          createOrder.isError
            ? getErrorMessage(
                createOrder.error,
                "Erro ao criar o pedido. Tente novamente.",
              )
            : null
        }
        onBuy={handleCreateOrder}
      />
    );
  };

  return (
    <section className="relative z-10 mx-auto w-full max-w-5xl space-y-6 px-4 py-8 text-slate-100 sm:px-6 sm:py-12">
      <div className="flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2 text-xs font-semibold text-slate-400 transition-all hover:bg-white/10 hover:text-slate-600 focus-visible:outline-2 focus-visible:outline-cyan-400"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar para a vitrine
        </Link>

        {tab !== "success" && (
          <button
            type="button"
            aria-label={`Excluir ${product.name}`}
            className="p-2 focus:opacity-100 text-slate-500 hover:text-rose-600 hover:bg-white/90 transition-all cursor-pointer bg-white/75 border border-slate-200/80 rounded-full shadow-xs"
            onClick={() => deleteMutation.mutate(product.id)}
            disabled={deleteMutation.isPending}
          >
            <Trash size={15} />
          </button>
        )}
      </div>

      <div className="rounded-xl bg-linear-to-br from-indigo-500/50 via-violet-500/30 to-cyan-400/50 p-px shadow-2xl shadow-black/50">
        <div className="grid grid-cols-1 overflow-hidden rounded-xl bg-slate-950/95 backdrop-blur-xl lg:grid-cols-12">
          {/* Vitrine (esquerda) */}
          <div
            className="relative flex min-h-60 flex-col justify-between border-b border-white/10 p-6 sm:min-h-72 lg:col-span-5 lg:border-b-0 lg:border-r"
            style={{
              backgroundImage:
                "linear-gradient(135deg, rgba(79,70,229,0.35) 0%, rgba(124,58,237,0.25) 55%, rgba(6,182,212,0.3) 100%)",
            }}
          >
            <div className="my-auto flex flex-col items-center justify-center space-y-3 py-6 text-center">
              <div className="flex h-20 w-20 items-center justify-center rounded-2xl border border-white/15 bg-slate-950/80 shadow-2xl">
                <Box className="h-10 w-10 text-indigo-300" />
              </div>
            </div>
          </div>

          {/* Conteúdo (direita): detalhes, pedido criado ou pagamento confirmado */}
          <div className="flex flex-col justify-between gap-6 p-6 sm:p-8 lg:col-span-7">
            {renderContent()}
          </div>
        </div>
      </div>
    </section>
  );
};
