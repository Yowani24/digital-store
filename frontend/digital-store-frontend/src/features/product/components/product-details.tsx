"use client";

import Image from "next/image";
import Link from "next/link";
import { notFound, useParams, useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Download, MapPin, ShoppingBag, Star, Store, Truck } from "lucide-react";
import { HttpError } from "@/lib/http";
import { formatBRL, formatDate } from "@/lib/format";
import { createProductReview, getProductReviews } from "@/service/product/review-service";
import { getRelatedProducts } from "@/service/product/product-service";
import type { ProductInterface } from "@/service/product/product-interface";
import { fetchProductById } from "../queries";
import { getPaidSalesCount, getProductCategory } from "../product-presentation";
import { ProductCard } from "./product-card";
import { createOrderFn } from "@/service/order/order-service";
import type { FulfillmentMethod, ShippingAddress } from "@/service/order/order-interface";
import { createCheckout } from "@/service/payment/payment-service";
import { getShippingAddress } from "@/service/user/user-service";

function getErrorMessage(error: unknown) {
  if (error instanceof HttpError && error.status === 401) {
    return "Entre na sua conta para enviar uma avaliação.";
  }
  return error instanceof Error ? error.message : "Não foi possível enviar a avaliação.";
}

function RatingStars({
  rating,
  size = "h-4 w-4",
}: {
  rating: number | null;
  size?: string;
}) {
  return (
    <span aria-label={rating === null ? "Sem avaliações" : `Nota ${rating.toFixed(1)} de 5`} className="inline-flex items-center gap-0.5">
      {Array.from({ length: 5 }, (_, index) => (
        <Star
          key={index}
          aria-hidden="true"
          className={`${size} ${
            rating !== null && index < Math.round(rating)
              ? "fill-amber-400 text-amber-400"
              : "text-slate-300"
          }`}
        />
      ))}
    </span>
  );
}

function ProductImageGallery({ product }: { product: ProductInterface }) {
  const images = product.images ?? [];
  const [selectedIndex, setSelectedIndex] = useState(0);
  const selectedImage = images[selectedIndex] ?? images[0];

  return (
    <div className="space-y-3">
      <div className="relative aspect-square min-h-72 overflow-hidden rounded-2xl bg-linear-to-br from-indigo-100 via-sky-50 to-cyan-100">
        {selectedImage ? (
          <Image
            src={selectedImage}
            alt={product.name}
            fill
            priority
            sizes="(max-width: 768px) 100vw, 50vw"
            className="object-contain p-6 sm:p-8"
          />
        ) : (
          <div className="flex h-full items-center justify-center p-8 text-center text-sm text-slate-500">
            Imagem do produto não disponível
          </div>
        )}
      </div>

      {images.length > 1 && (
        <div
          className="scrollBarStyles flex gap-2 overflow-x-auto pb-2"
          role="group"
          aria-label="Imagens do produto"
        >
          {images.map((image, index) => (
            <button
              key={`${image}-${index}`}
              type="button"
              onClick={() => setSelectedIndex(index)}
              aria-label={`Ver imagem ${index + 1} de ${images.length}`}
              aria-pressed={selectedIndex === index}
              className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border bg-white p-1 transition sm:h-20 sm:w-20 ${
                selectedIndex === index
                  ? "border-indigo-500 ring-2 ring-indigo-100"
                  : "border-slate-200 hover:border-indigo-300"
              }`}
            >
              <Image
                src={image}
                alt=""
                fill
                sizes="80px"
                className="object-contain p-1"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function ReviewSection({ productId }: { productId: string }) {
  const queryClient = useQueryClient();
  const [rating, setRating] = useState("5");
  const [comment, setComment] = useState("");
  const reviewsQuery = useQuery({
    queryKey: ["product-reviews", productId],
    queryFn: () => getProductReviews(productId),
  });
  const reviewMutation = useMutation({
    mutationFn: () =>
      createProductReview(productId, {
        rating: Number(rating),
        comment: comment.trim() || undefined,
      }),
    onSuccess: async () => {
      setComment("");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["product-reviews", productId] }),
        queryClient.invalidateQueries({ queryKey: ["products", productId] }),
        queryClient.invalidateQueries({ queryKey: ["products"] }),
      ]);
    },
  });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    reviewMutation.mutate();
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-slate-900">Avaliações dos clientes</h2>
        <span className="text-sm text-slate-500">
          {reviewsQuery.data?.length ?? 0}{" "}
          {(reviewsQuery.data?.length ?? 0) === 1 ? "avaliação" : "avaliações"}
        </span>
      </div>

      {reviewsQuery.isError ? (
        <p role="alert" className="mt-4 text-sm text-rose-700">
          Não foi possível carregar as avaliações.
        </p>
      ) : reviewsQuery.isPending ? (
        <p role="status" className="mt-4 text-sm text-slate-500">Carregando avaliações...</p>
      ) : reviewsQuery.data.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
          Este produto ainda não recebeu avaliações.
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-slate-100">
          {reviewsQuery.data.map((review) => (
            <li key={review.id} className="py-4 first:pt-0 last:pb-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-medium text-slate-800">{review.user.name}</p>
                <time dateTime={review.createdAt} className="text-xs text-slate-500">
                  {formatDate(review.createdAt)}
                </time>
              </div>
              <RatingStars rating={review.rating} size="h-3.5 w-3.5" />
              {review.comment && <p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-600">{review.comment}</p>}
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={handleSubmit} className="mt-6 border-t border-slate-100 pt-5">
        <h3 className="text-sm font-semibold text-slate-900">Avalie este produto</h3>
        <div className="mt-3 grid gap-3 sm:grid-cols-[180px_1fr_auto]">
          <label className="text-xs font-medium text-slate-600">
            Sua nota
            <select
              value={rating}
              onChange={(event) => setRating(event.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800"
            >
              <option value="5">5 — Excelente</option>
              <option value="4">4 — Muito bom</option>
              <option value="3">3 — Bom</option>
              <option value="2">2 — Regular</option>
              <option value="1">1 — Ruim</option>
            </select>
          </label>
          <label className="text-xs font-medium text-slate-600">
            Comentário (opcional)
            <input
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              maxLength={1000}
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-800"
              placeholder="Conte sua experiência"
            />
          </label>
          <button
            type="submit"
            disabled={reviewMutation.isPending}
            className="h-10 self-end rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            {reviewMutation.isPending ? "Enviando..." : "Enviar avaliação"}
          </button>
        </div>
        {reviewMutation.isError && (
          <p role="alert" className="mt-3 text-sm text-rose-700">{getErrorMessage(reviewMutation.error)}</p>
        )}
        {reviewMutation.error instanceof HttpError && reviewMutation.error.status === 401 && (
          <Link
            href={`/login?next=${encodeURIComponent(`/product/${productId}`)}`}
            className="mt-2 inline-flex text-sm font-semibold text-indigo-600 hover:text-indigo-800"
          >
            Entrar para avaliar
          </Link>
        )}
      </form>
    </section>
  );
}

function ProductSummary({ product }: { product: ProductInterface }) {
  const router = useRouter();
  const salesCount = getPaidSalesCount(product);
  const isPhysical = product.productType === "PHYSICAL";
  const available = product.active && (!isPhysical || (product.stock ?? 0) > 0);
  const [fulfillmentMethod, setFulfillmentMethod] = useState<FulfillmentMethod>(
    isPhysical
      ? product.pickupAvailable
        ? "PICKUP"
        : "SHIPPING"
      : "DIGITAL",
  );
  const savedAddressQuery = useQuery({
    queryKey: ["user-shipping-address"],
    queryFn: getShippingAddress,
    enabled: isPhysical && fulfillmentMethod === "SHIPPING",
    retry: false,
  });
  const [addressChoice, setAddressChoice] = useState<"saved" | "custom">(
    "saved",
  );
  const [shippingAddress, setShippingAddress] = useState<ShippingAddress>({
    postalCode: "",
    street: "",
    number: "",
    complement: "",
    neighborhood: "",
    city: "",
    state: "",
  });
  const currentShippingAddress =
    addressChoice === "saved" && savedAddressQuery.data
      ? savedAddressQuery.data
      : shippingAddress;
  const shippingFeeCents =
    fulfillmentMethod === "SHIPPING" ? product.shippingFeeCents : 0;
  const estimatedTotalCents =
    product.priceCents + (shippingFeeCents ?? 0);
  const orderMutation = useMutation({
    mutationFn: () =>
      createOrderFn({
        productId: product.id,
        fulfillmentMethod,
        ...(fulfillmentMethod === "SHIPPING"
          ? { shippingAddress: currentShippingAddress }
          : {}),
      }),
  });
  const checkoutMutation = useMutation({
    mutationFn: createCheckout,
    onSuccess: (checkout) => {
      if (checkout.status === "ready") {
        window.location.assign(checkout.url);
        return;
      }
      router.push("/account/orders");
    },
  });

  function updateShippingAddress(
    field: keyof ShippingAddress,
    value: string,
  ) {
    setShippingAddress((current) => ({ ...current, [field]: value }));
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
          {getProductCategory(product)}
        </span>
        <span className={`rounded-full px-3 py-1 text-xs font-medium ${available ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>
          {available ? "Disponível" : "Indisponível"}
        </span>
      </div>
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">{product.name}</h1>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-500">
          <RatingStars rating={product.averageRating} size="h-4 w-4" />
          <span>
            {product.averageRating === null
              ? "Sem avaliações"
              : `${product.averageRating.toFixed(1)} (${product.reviewsCount})`}
          </span>
          <span aria-hidden="true">·</span>
          <ShoppingBag aria-hidden="true" className="h-4 w-4" />
          <span>{salesCount} {salesCount === 1 ? "venda" : "vendas"}</span>
        </div>
      </div>
      <p className="whitespace-pre-line text-base leading-7 text-slate-600">{product.description}</p>
      <Link
        href={`/stores/${encodeURIComponent(product.store.slug)}`}
        className="inline-flex items-center gap-2 text-sm font-medium text-indigo-600 hover:text-indigo-800"
      >
        <Store aria-hidden="true" className="h-4 w-4" />
        Ver loja {product.store.name}
      </Link>
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-sm font-medium text-slate-500">Preço</p>
        <p className="mt-1 text-3xl font-bold tracking-tight text-slate-900">{formatBRL(product.priceCents)}</p>
        <div className="mt-4 space-y-2 text-sm text-slate-600">
          {isPhysical ? (
            <>
              <p className="flex items-center gap-2">
                <Truck aria-hidden="true" className="h-4 w-4 text-indigo-600" />
                {product.shippingAvailable
                  ? product.shippingFeeCents
                    ? `Envio: ${formatBRL(product.shippingFeeCents)}`
                    : "Envio grátis"
                  : "Envio indisponível"}
              </p>
              <p className="flex items-center gap-2">
                <MapPin aria-hidden="true" className="h-4 w-4 text-indigo-600" />
                {product.pickupAvailable ? "Retirada disponível" : "Retirada indisponível"}
              </p>
              <p>Estoque: {product.stock ?? 0} unidades</p>
            </>
          ) : (
            <p className="flex items-center gap-2">
              <Download aria-hidden="true" className="h-4 w-4 text-indigo-600" />
              Produto digital
            </p>
          )}
        </div>
        {orderMutation.data ? (
          <div className="mt-5 space-y-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <p className="font-semibold text-emerald-900">
              Pedido criado — aguardando pagamento
            </p>
            <p className="text-sm text-emerald-800">
              {formatBRL(orderMutation.data.totalCents)} no total
              {fulfillmentMethod === "SHIPPING"
                ? `, incluindo frete de ${formatBRL(product.shippingFeeCents ?? 0)}`
                : ""}
              .
            </p>
            <button
              type="button"
              disabled={checkoutMutation.isPending}
              onClick={() => checkoutMutation.mutate(orderMutation.data.id)}
              className="h-11 w-full rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:cursor-wait disabled:opacity-60"
            >
              {checkoutMutation.isPending ? "Abrindo pagamento..." : "Comprar"}
            </button>
            <Link
              href="/account/orders"
              className="inline-flex text-sm font-medium text-indigo-700 underline underline-offset-4"
            >
              Ver meus pedidos
            </Link>
            {checkoutMutation.isError && (
              <p role="alert" className="text-xs leading-5 text-rose-700">
                {checkoutMutation.error instanceof Error
                  ? checkoutMutation.error.message
                  : "Não foi possível abrir o pagamento."}{" "}
                O pedido continua pendente e pode ser pago em Meus pedidos.
              </p>
            )}
          </div>
        ) : (
        <form
          className="mt-5 space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            orderMutation.mutate();
          }}
        >
          {isPhysical && (
            <label className="block text-xs font-medium text-slate-600">
              Forma de entrega
              <select
                value={fulfillmentMethod}
                onChange={(event) =>
                  setFulfillmentMethod(event.target.value as FulfillmentMethod)
                }
                className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800"
              >
                {product.shippingAvailable && (
                  <option value="SHIPPING">Entrega</option>
                )}
                {product.pickupAvailable && (
                  <option value="PICKUP">Retirada</option>
                )}
              </select>
            </label>
          )}
          {fulfillmentMethod === "SHIPPING" && (
            <div className="space-y-3">
              <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
                Frete:{" "}
                {product.shippingFeeCents === null
                  ? "não configurado"
                  : product.shippingFeeCents === 0
                    ? "grátis"
                    : formatBRL(product.shippingFeeCents)}
              </p>
              {savedAddressQuery.isPending ? (
                <p role="status" className="text-sm text-slate-500">
                  Carregando endereço ativo...
                </p>
              ) : (
                <>
                  {savedAddressQuery.data && (
                    <fieldset className="space-y-2 rounded-lg border border-slate-200 p-3">
                      <legend className="px-1 text-xs font-semibold text-slate-700">
                        Endereço de entrega
                      </legend>
                      <label className="flex items-start gap-2 text-sm text-slate-700">
                        <input
                          type="radio"
                          name="shipping-address-choice"
                          checked={addressChoice === "saved"}
                          onChange={() => setAddressChoice("saved")}
                        />
                        <span>
                          Usar endereço ativo cadastrado
                          <span className="mt-1 block text-xs text-slate-500">
                            {savedAddressQuery.data.street},{" "}
                            {savedAddressQuery.data.number},{" "}
                            {savedAddressQuery.data.city}/
                            {savedAddressQuery.data.state} — CEP{" "}
                            {savedAddressQuery.data.postalCode}
                          </span>
                        </span>
                      </label>
                      <label className="flex items-center gap-2 text-sm text-slate-700">
                        <input
                          type="radio"
                          name="shipping-address-choice"
                          checked={addressChoice === "custom"}
                          onChange={() => setAddressChoice("custom")}
                        />
                        Informar outro endereço
                      </label>
                    </fieldset>
                  )}
                  {(!savedAddressQuery.data || addressChoice === "custom") && (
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
                        <label
                          key={field}
                          className="text-xs font-medium text-slate-600"
                        >
                          {label}
                          <input
                            value={shippingAddress[field] ?? ""}
                            onChange={(event) =>
                              updateShippingAddress(field, event.target.value)
                            }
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
                  )}
                </>
              )}
              {savedAddressQuery.isError && (
                <p className="text-xs text-slate-600">
                  {savedAddressQuery.error instanceof HttpError &&
                  savedAddressQuery.error.status === 401
                    ? "Entre na sua conta para carregar um endereço salvo. Você também pode informar o endereço deste pedido."
                    : "Não foi possível carregar o endereço salvo; informe o endereço deste pedido."}
                </p>
              )}
            </div>
          )}
          <div className="space-y-1 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
            <div className="flex justify-between gap-3 text-slate-600">
              <span>Produto</span>
              <span>{formatBRL(product.priceCents)}</span>
            </div>
            <div className="flex justify-between gap-3 text-slate-600">
              <span>Frete</span>
              <span>
                {fulfillmentMethod !== "SHIPPING"
                  ? "Não aplicável"
                  : shippingFeeCents === null
                    ? "Não configurado"
                    : shippingFeeCents === 0
                      ? "Grátis"
                      : formatBRL(shippingFeeCents)}
              </span>
            </div>
            <div className="flex justify-between gap-3 border-t border-slate-200 pt-2 font-semibold text-slate-900">
              <span>Total estimado</span>
              <span>
                {shippingFeeCents === null
                  ? "Indisponível"
                  : formatBRL(estimatedTotalCents)}
              </span>
            </div>
          </div>
          <button
            type="submit"
            disabled={
              !available ||
              orderMutation.isPending ||
              (fulfillmentMethod === "SHIPPING" &&
                (savedAddressQuery.isPending ||
                  product.shippingFeeCents === null))
            }
            className="h-11 w-full rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {orderMutation.isPending ? "Criando pedido..." : "Criar pedido"}
          </button>
          {orderMutation.isError && (
            <p role="alert" className="text-xs leading-5 text-rose-700">
              {orderMutation.error instanceof HttpError &&
              orderMutation.error.status === 401
                ? "Entre na sua conta para continuar com a compra."
                : orderMutation.error instanceof Error
                  ? orderMutation.error.message
                  : "Não foi possível iniciar o pagamento."}
            </p>
          )}
          {orderMutation.error instanceof HttpError &&
            orderMutation.error.status === 401 && (
              <Link
                href={`/login?next=${encodeURIComponent(`/product/${product.id}`)}`}
                className="inline-flex text-sm font-semibold text-indigo-600 hover:text-indigo-800"
              >
                Entrar para comprar
              </Link>
            )}
        </form>
        )}
      </div>
    </div>
  );
}

export const ProductDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { data: product } = useSuspenseQuery(fetchProductById(id));
  const relatedQuery = useQuery({
    queryKey: ["related-products", id],
    queryFn: () => getRelatedProducts(id, 6),
  });

  if (!product) notFound();

  return (
    <div className="mx-auto w-full max-w-7xl space-y-10 px-4 py-6 sm:px-6 sm:py-8 lg:px-7">
      <nav aria-label="Breadcrumb" className="text-sm text-slate-500">
        <ol className="flex flex-wrap items-center gap-2">
          <li><Link href="/" className="hover:text-indigo-600">Início</Link></li>
          <li aria-hidden="true">/</li>
          <li>{getProductCategory(product)}</li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="font-medium text-slate-800">{product.name}</li>
        </ol>
      </nav>

      <section className="grid items-start gap-8 md:grid-cols-2">
        <ProductImageGallery key={product.id} product={product} />
        <ProductSummary product={product} />
      </section>

      <section className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(250px,1fr)]">
        <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold text-slate-900">Descrição do produto</h2>
          <p className="mt-4 whitespace-pre-line text-sm leading-7 text-slate-600">{product.description}</p>
        </article>
        <aside className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">Detalhes</h2>
          <dl className="mt-4 divide-y divide-slate-100 text-sm">
            <div className="flex justify-between gap-3 py-3"><dt className="text-slate-500">Categoria</dt><dd className="text-right font-medium text-slate-800">{getProductCategory(product)}</dd></div>
            <div className="flex justify-between gap-3 py-3"><dt className="text-slate-500">Tipo</dt><dd className="font-medium text-slate-800">{product.productType === "DIGITAL" ? "Digital" : "Físico"}</dd></div>
            <div className="flex justify-between gap-3 py-3"><dt className="text-slate-500">Vendas</dt><dd className="font-medium text-slate-800">{getPaidSalesCount(product)}</dd></div>
            <div className="flex justify-between gap-3 py-3"><dt className="text-slate-500">Publicado</dt><dd className="font-medium text-slate-800">{formatDate(product.createdAt)}</dd></div>
          </dl>
        </aside>
      </section>

      <ReviewSection productId={product.id} />

      {relatedQuery.data && relatedQuery.data.length > 0 && (
        <section>
          <h2 className="mb-5 text-xl font-bold text-slate-900">Ver também</h2>
          <div className="mx-auto grid max-w-6xl grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
            {relatedQuery.data.map((relatedProduct) => (
              <ProductCard key={relatedProduct.id} product={relatedProduct} />
            ))}
          </div>
        </section>
      )}
      {relatedQuery.isError && (
        <p role="status" className="text-sm text-slate-500">Não foi possível carregar recomendações no momento.</p>
      )}
    </div>
  );
};
