"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { notFound, useParams, useRouter } from "next/navigation";
import {
  useMutation,
  useQuery,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { parseAsString, parseAsStringLiteral, useQueryState } from "nuqs";
import {
  ArrowUpRight,
  Box,
  CheckCircle2,
  ChevronRight,
  CreditCard,
  Download,
  Loader2,
  MapPin,
  ShieldCheck,
  ShoppingBag,
  Trash,
  Truck,
  type LucideIcon,
} from "lucide-react";
import type { ProductInterface } from "@/service/product/product-interface";
import type {
  FulfillmentMethod,
  ShippingAddress,
} from "@/service/order/order-interface";
import {
  createOrderFn,
  type CreateOrderInput,
} from "@/service/order/order-service";
import { createCheckout } from "@/service/payment/payment-service";
import { fetchProductById, fetchProducts } from "../queries";
import { formatBRL, formatDate } from "@/lib/format";
import Link from "next/link";
import { deleteProduct } from "@/service/product/product-service";
import { getPaidSalesCount, getProductCategory } from "../product-presentation";
import { ProductCard } from "./product-card";

/* --------------------------------- Tipos ---------------------------------- */

export interface CreatedOrder {
  id: string;
  status?: string;
  totalCents?: number;
  fulfillmentMethod?: FulfillmentMethod;
}

export const PRODUCT_TABS = ["details", "order", "success"] as const;
export type ProductTab = (typeof PRODUCT_TABS)[number];

/* ------------------------------- Constantes ------------------------------- */

const ORDER_STATUS_LABEL: Record<string, string> = {
  PENDING: "Aguardando pagamento",
  PAID: "Pago",
  CANCELLED: "Cancelado",
  EXPIRED: "Expirado",
};

/* -------------------------------- Helpers --------------------------------- */

const getFileFormat = (filePath: string | null): string => {
  if (!filePath) return "—";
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
  <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
    <Icon className={`h-4 w-4 shrink-0 ${iconClassName}`} />
    <div className="min-w-0 text-xs">
      <p className="font-semibold text-slate-800">{title}</p>
      <p className="truncate text-slate-500">{children}</p>
    </div>
  </div>
);

const DetailTitle: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => (
  <h1
    className="wrap-break-word text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl"
  >
    {children}
  </h1>
);

const PrimaryButton: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement>
> = ({ children, className = "", ...props }) => (
  <button
    type="button"
    className={`inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:pointer-events-none disabled:opacity-50 ${className}`}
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
        className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700"
      >
        <CheckCircle2 className="h-4 w-4" />
        Pedido criado com sucesso
      </div>

      <div className="space-y-1.5">
        <DetailTitle>Pedido #{order.id} gerado</DetailTitle>
        <p className="text-sm leading-relaxed text-slate-600">
          Seu pedido de{" "}
          <span className="font-semibold text-slate-900">{product.name}</span>{" "}
          foi registrado. Inicie o pagamento para concluir a compra.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
        <InfoCard
          icon={ShieldCheck}
          iconClassName="text-emerald-600"
          title="Status do pedido"
        >
          {ORDER_STATUS_LABEL[order.status ?? "PENDING"] ??
            order.status ??
            ORDER_STATUS_LABEL.PENDING}
        </InfoCard>

        <InfoCard
          icon={CreditCard}
          iconClassName="text-cyan-600"
          title="Valor total"
        >
          {formatBRL(order.totalCents ?? product.priceCents)}
        </InfoCard>
        {order.fulfillmentMethod && (
          <InfoCard
            icon={
              order.fulfillmentMethod === "DIGITAL"
                ? Download
                : order.fulfillmentMethod === "SHIPPING"
                  ? Truck
                  : MapPin
            }
            iconClassName="text-indigo-600"
            title="Forma de entrega"
          >
            {order.fulfillmentMethod === "DIGITAL"
              ? "Entrega digital"
              : order.fulfillmentMethod === "SHIPPING"
                ? "Envio ao endereço informado"
                : "Retirada no local"}
          </InfoCard>
        )}
      </div>

      {errorMessage && (
        <p
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {errorMessage}
        </p>
      )}
    </div>

    <div className="flex flex-col gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:items-center sm:justify-between">
      <button
        type="button"
        onClick={onBackToDetails}
        disabled={isStartingPayment}
        className="inline-flex h-11 cursor-pointer items-center justify-center rounded-xl border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:pointer-events-none disabled:opacity-50"
      >
        Voltar aos detalhes
      </button>

      <PrimaryButton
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
      </PrimaryButton>
    </div>
  </div>
);

/* ------------------ Visão: pagamento confirmado (placeholder) -------------- */

const PaymentSuccessView: React.FC = () => (
  <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
    <CheckCircle2 className="h-12 w-12 text-emerald-600" />
    <DetailTitle>Pagamento confirmado</DetailTitle>
    <p className="text-sm text-slate-600">
      Obrigado pela sua compra. O pagamento foi confirmado.
    </p>
  </div>
);

const ProductGallery: React.FC<{
  product: ProductInterface;
  salesCount: number;
}> = ({ product, salesCount }) => {
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const images = product.images ?? [];
  const activeImage = images[activeImageIndex];

  return (
    <div className="space-y-3">
      <div className="relative flex h-[340px] items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-linear-to-br from-violet-100 via-indigo-50 to-cyan-100 xl:h-[440px]">
        {activeImage ? (
          <Image
            src={activeImage}
            alt={`${product.name} - imagem ${activeImageIndex + 1}`}
            fill
            sizes="(max-width: 768px) 100vw, 50vw"
            className="object-cover"
          />
        ) : (
          <div className="flex h-28 w-28 items-center justify-center rounded-3xl bg-white shadow-lg">
            <Box aria-hidden="true" className="h-14 w-14 text-indigo-500" />
          </div>
        )}

        {salesCount > 0 && (
          <span className="absolute left-5 top-5 z-10 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-emerald-700 shadow-sm">
            {salesCount} {salesCount === 1 ? "venda" : "vendas"}
          </span>
        )}
        <span className="absolute bottom-5 left-5 z-10 rounded-full border border-white/80 bg-white/80 px-3 py-1.5 text-xs font-medium text-slate-600">
          {product.productType === "PHYSICAL"
            ? "Produto físico"
            : "Produto digital"}
        </span>
      </div>

      {images.length > 1 && (
        <div className="grid grid-cols-5 gap-2 sm:grid-cols-6">
          {images.map((image, index) => (
            <button
              key={`${image}-${index}`}
              type="button"
              onClick={() => setActiveImageIndex(index)}
              aria-label={`Ver imagem ${index + 1} de ${product.name}`}
              aria-pressed={activeImageIndex === index}
              className={`relative aspect-square overflow-hidden rounded-lg border-2 ${
                activeImageIndex === index
                  ? "border-indigo-600"
                  : "border-transparent"
              }`}
            >
              <Image
                src={image}
                alt=""
                fill
                sizes="80px"
                className="object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

/* --------------------------- Visão: detalhes do produto -------------------- */

const CheckoutInput: React.FC<
  React.InputHTMLAttributes<HTMLInputElement> & { label: string }
> = ({ label, className = "", ...props }) => (
  <label
    className={`block min-w-0 text-xs font-medium text-slate-600 ${className}`}
  >
    {label}
    <input
      {...props}
      className="mt-1 h-10 w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none transition-colors placeholder:text-slate-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
    />
  </label>
);

const ProductInfoView: React.FC<{
  product: ProductInterface;
  salesCount: number;
  isPending: boolean;
  errorMessage: string | null;
  onBuy: (details: {
    customerName: string;
    customerEmail: string;
    fulfillmentMethod: FulfillmentMethod;
    shippingAddress?: ShippingAddress;
  }) => void;
}> = ({ product, salesCount, isPending, errorMessage, onBuy }) => {
  const isPhysical = product.productType === "PHYSICAL";
  const isAvailable =
    product.active && (!isPhysical || (product.stock ?? 0) > 0);
  const initialFulfillment: FulfillmentMethod =
    !isPhysical
      ? "DIGITAL"
      : product.shippingAvailable
        ? "SHIPPING"
        : "PICKUP";
  const [fulfillmentMethod, setFulfillmentMethod] =
    useState<FulfillmentMethod>(initialFulfillment);
  const shippingFeeCents =
    fulfillmentMethod === "SHIPPING" ? (product.shippingFeeCents ?? 0) : 0;
  const totalCents = product.priceCents + shippingFeeCents;

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const details: {
      customerName: string;
      customerEmail: string;
      fulfillmentMethod: FulfillmentMethod;
      shippingAddress?: ShippingAddress;
    } = {
      customerName: String(formData.get("customerName")).trim(),
      customerEmail: String(formData.get("customerEmail")).trim(),
      fulfillmentMethod,
    };

    if (fulfillmentMethod === "SHIPPING") {
      details.shippingAddress = {
        postalCode: String(formData.get("postalCode")).replace(/\D/g, ""),
        street: String(formData.get("street")).trim(),
        number: String(formData.get("number")).trim(),
        complement: String(formData.get("complement")).trim() || undefined,
        neighborhood: String(formData.get("neighborhood")).trim(),
        city: String(formData.get("city")).trim(),
        state: String(formData.get("state")).trim().toUpperCase(),
      };
    }

    onBuy(details);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
          {getProductCategory(product)}
        </span>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
            isAvailable
              ? "bg-emerald-50 text-emerald-700"
              : "bg-slate-100 text-slate-500"
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              isAvailable ? "bg-emerald-500" : "bg-slate-400"
            }`}
          />
          {isAvailable ? "Disponível" : "Indisponível"}
        </span>
        <span className="inline-flex items-center gap-1 text-xs text-slate-500">
          <ShoppingBag aria-hidden="true" className="h-3.5 w-3.5" />
          {salesCount} {salesCount === 1 ? "venda" : "vendas"}
        </span>
      </div>

      <div className="space-y-3">
        <DetailTitle>{product.name}</DetailTitle>
        <p className="text-base leading-7 text-slate-600">
          {product.description}
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
      >
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className="block text-sm font-medium text-slate-500">
              Preço
            </span>
            <span className="text-3xl font-bold tracking-tight text-slate-900">
              {formatBRL(product.priceCents)}
            </span>
          </div>
          <span className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700">
            <ShieldCheck aria-hidden="true" className="h-4 w-4" />
            Compra segura
          </span>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <CheckoutInput
            label="Seu nome"
            name="customerName"
            autoComplete="name"
            required
            maxLength={120}
          />
          <CheckoutInput
            label="E-mail"
            name="customerEmail"
            type="email"
            autoComplete="email"
            required
            maxLength={254}
          />
        </div>

        {isPhysical && (
          <fieldset className="mt-5 min-w-0 space-y-3">
            <legend className="text-sm font-semibold text-slate-800">
              Como deseja receber?
            </legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {product.shippingAvailable && (
                <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 text-sm text-slate-700">
                  <input
                    type="radio"
                    name="fulfillmentMethod"
                    value="SHIPPING"
                    checked={fulfillmentMethod === "SHIPPING"}
                    onChange={() => setFulfillmentMethod("SHIPPING")}
                    className="h-4 w-4 accent-indigo-600"
                  />
                  <Truck
                    aria-hidden="true"
                    className="h-4 w-4 text-indigo-600"
                  />
                  Envio —{" "}
                  {product.shippingFeeCents
                    ? formatBRL(product.shippingFeeCents)
                    : "grátis"}
                </label>
              )}
              {product.pickupAvailable && (
                <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 text-sm text-slate-700">
                  <input
                    type="radio"
                    name="fulfillmentMethod"
                    value="PICKUP"
                    checked={fulfillmentMethod === "PICKUP"}
                    onChange={() => setFulfillmentMethod("PICKUP")}
                    className="h-4 w-4 accent-indigo-600"
                  />
                  <MapPin
                    aria-hidden="true"
                    className="h-4 w-4 text-indigo-600"
                  />
                  Retirada no local
                </label>
              )}
            </div>

            {fulfillmentMethod === "SHIPPING" && (
              <div className="space-y-3 rounded-xl bg-slate-50 p-3 sm:p-4">
                <p className="text-xs font-semibold text-slate-700">
                  Endereço de entrega
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <CheckoutInput
                    label="CEP"
                    name="postalCode"
                    autoComplete="postal-code"
                    inputMode="numeric"
                    pattern="[0-9]{5}-?[0-9]{3}"
                    maxLength={9}
                    required
                  />
                  <CheckoutInput
                    label="Estado (UF)"
                    name="state"
                    autoComplete="address-level1"
                    minLength={2}
                    maxLength={2}
                    required
                  />
                  <CheckoutInput
                    label="Rua / Avenida"
                    name="street"
                    autoComplete="address-line1"
                    required
                    maxLength={160}
                  />
                  <CheckoutInput
                    label="Número"
                    name="number"
                    required
                    maxLength={20}
                  />
                  <CheckoutInput
                    label="Bairro"
                    name="neighborhood"
                    autoComplete="address-level3"
                    required
                    maxLength={100}
                  />
                  <CheckoutInput
                    label="Cidade"
                    name="city"
                    autoComplete="address-level2"
                    required
                    maxLength={100}
                  />
                  <CheckoutInput
                    label="Complemento (opcional)"
                    name="complement"
                    autoComplete="address-line2"
                    maxLength={100}
                    className="sm:col-span-2"
                  />
                </div>
              </div>
            )}

            {fulfillmentMethod === "PICKUP" && product.pickupInstructions && (
              <p className="rounded-xl bg-indigo-50 px-3 py-2.5 text-sm leading-5 text-indigo-800">
                {product.pickupInstructions}
              </p>
            )}
          </fieldset>
        )}

        <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-sm">
          <span className="text-slate-600">
            {fulfillmentMethod === "SHIPPING" ? "Produto + frete" : "Total"}
          </span>
          <span className="font-bold text-slate-900">
            {formatBRL(totalCents)}
          </span>
        </div>

        <PrimaryButton
          type="submit"
          className="mt-4 w-full"
          disabled={!isAvailable || isPending}
          aria-busy={isPending}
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
        </PrimaryButton>
        <p className="mt-3 text-center text-xs text-slate-500">
          Você seguirá para o pagamento na próxima etapa.
        </p>
      </form>

      {isPhysical ? (
        <div className="grid gap-3 xl:grid-cols-2">
          {product.shippingAvailable && (
            <InfoCard
              icon={Truck}
              iconClassName="text-cyan-600"
              title="Envio"
            >
              Frete de{" "}
              {product.shippingFeeCents
                ? formatBRL(product.shippingFeeCents)
                : "graça"}
            </InfoCard>
          )}
          {product.pickupAvailable && (
            <InfoCard
              icon={MapPin}
              iconClassName="text-indigo-600"
              title="Retirada no local"
            >
              Disponível conforme as instruções do produto
            </InfoCard>
          )}
        </div>
      ) : (
        <div className="grid gap-3 xl:grid-cols-2">
          <InfoCard
            icon={Download}
            iconClassName="text-cyan-600"
            title="Entrega digital"
          >
            Disponível após a confirmação do pagamento
          </InfoCard>
          <InfoCard
            icon={ShieldCheck}
            iconClassName="text-emerald-600"
            title="Pagamento protegido"
          >
            Processado com segurança
          </InfoCard>
        </div>
      )}

      {errorMessage && (
        <p
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {errorMessage}
        </p>
      )}
    </div>
  );
};

/* ------------------------------- Componente -------------------------------- */

export const ProductDetail: React.FC = () => {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const { data: product } = useSuspenseQuery(fetchProductById(id));
  const { data: products = [], isError: recommendationsError } =
    useQuery(fetchProducts());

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

  const salesCount = getPaidSalesCount(product);
  const isProductAvailable =
    product.active &&
    (product.productType === "DIGITAL" || (product.stock ?? 0) > 0);
  const relatedProducts = products
    .filter((item) => item.active && item.id !== product.id)
    .slice(0, 3);

  const handleCreateOrder = (
    details: Omit<CreateOrderInput, "productId">,
  ) => {
    const input: CreateOrderInput = {
      productId: product.id,
      ...details,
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
        key={product.id}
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

  const isDetailsView = tab === "details" || (tab === "order" && !createdOrder);

  return (
    <div className="mx-auto w-full max-w-7xl space-y-7 px-4 py-6 sm:px-6 sm:py-8 lg:px-7">
      <div className="flex items-center justify-between gap-4">
        <nav aria-label="Breadcrumb" className="min-w-0">
          <ol className="flex min-w-0 flex-wrap items-center gap-2 text-sm text-slate-500">
            <li>
              <Link href="/" className="transition-colors hover:text-indigo-600">
                Início
              </Link>
            </li>
            <li aria-hidden="true">
              <ChevronRight className="h-4 w-4" />
            </li>
            <li>{getProductCategory(product)}</li>
            <li aria-hidden="true">
              <ChevronRight className="h-4 w-4" />
            </li>
            <li
              aria-current="page"
              className="max-w-[min(50vw,24rem)] truncate font-medium text-slate-800"
            >
              {product.name}
            </li>
          </ol>
        </nav>

        {tab !== "success" && (
          <button
            type="button"
            aria-label={`Excluir ${product.name}`}
            title="Excluir produto"
            aria-busy={deleteMutation.isPending}
            className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 shadow-sm transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500 disabled:cursor-not-allowed disabled:opacity-50"
            onClick={() => deleteMutation.mutate(product.id)}
            disabled={deleteMutation.isPending}
          >
            {deleteMutation.isPending ? (
              <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
            ) : (
              <Trash aria-hidden="true" className="h-4 w-4" />
            )}
          </button>
        )}
      </div>

      {isDetailsView ? (
        <div className="space-y-10">
          <section className="grid items-start gap-8 md:grid-cols-2">
            <ProductGallery
              key={product.id}
              product={product}
              salesCount={salesCount}
            />

            <div className="min-w-0 py-1">{renderContent()}</div>
          </section>

          <section className="grid gap-6 lg:grid-cols-3">
            <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 lg:col-span-2">
              <h2 className="text-xl font-bold text-slate-900">
                Descrição do produto
              </h2>
              <p className="mt-4 whitespace-pre-line text-sm leading-7 text-slate-600 sm:text-base">
                {product.description}
              </p>
            </article>

            <aside className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold text-slate-900">
                Detalhes do produto
              </h2>
              <dl className="mt-4 divide-y divide-slate-100 text-sm">
                {product.productType === "DIGITAL" ? (
                  <div className="flex items-center justify-between gap-4 py-3">
                    <dt className="text-slate-500">Formato</dt>
                    <dd className="font-medium text-slate-800">
                      {getFileFormat(product.filePath)}
                    </dd>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between gap-4 py-3">
                      <dt className="text-slate-500">Estoque</dt>
                      <dd className="font-medium text-slate-800">
                        {product.stock ?? 0} unidades
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-4 py-3">
                      <dt className="text-slate-500">Envio</dt>
                      <dd className="font-medium text-slate-800">
                        {product.shippingAvailable
                          ? product.shippingFeeCents
                            ? formatBRL(product.shippingFeeCents)
                            : "Grátis"
                          : "Indisponível"}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-4 py-3">
                      <dt className="text-slate-500">Retirada</dt>
                      <dd className="font-medium text-slate-800">
                        {product.pickupAvailable
                          ? "Disponível"
                          : "Indisponível"}
                      </dd>
                    </div>
                  </>
                )}
                <div className="flex items-center justify-between gap-4 py-3">
                  <dt className="text-slate-500">Disponibilidade</dt>
                  <dd
                    className={
                      isProductAvailable
                        ? "font-medium text-emerald-700"
                        : "font-medium text-slate-500"
                    }
                  >
                    {isProductAvailable ? "Disponível" : "Indisponível"}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-3">
                  <dt className="text-slate-500">Publicado em</dt>
                  <dd className="font-medium text-slate-800">
                    {formatDate(product.createdAt)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-3">
                  <dt className="text-slate-500">Vendas</dt>
                  <dd className="font-medium text-slate-800">{salesCount}</dd>
                </div>
              </dl>
            </aside>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl font-bold text-slate-900">
                Avaliações dos clientes
              </h2>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-500">
                Sem avaliações
              </span>
            </div>
            <p className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
              Este produto ainda não recebeu avaliações.
            </p>
          </section>

          {relatedProducts.length > 0 && (
            <section>
              <h2 className="mb-5 text-xl font-bold text-slate-900">
                Ver também
              </h2>
              <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5">
                {relatedProducts.map((relatedProduct) => (
                  <ProductCard
                    key={relatedProduct.id}
                    product={relatedProduct}
                  />
                ))}
              </div>
            </section>
          )}

          {recommendationsError && (
            <p role="status" className="text-sm text-slate-500">
              Não foi possível carregar recomendações no momento.
            </p>
          )}
        </div>
      ) : (
        <section className="mx-auto min-h-80 max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          {renderContent()}
        </section>
      )}
    </div>
  );
};
