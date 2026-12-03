"use client";

import Image from "next/image";
import React, { useEffect, useState } from "react";
import { useForm, useWatch, type Control } from "react-hook-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Tag,
  AlignLeft,
  Coins,
  FileArchive,
  Send,
  CheckCircle2,
  LoaderCircle,
  MapPin,
  Package,
  Truck,
  ImagePlus,
  X,
} from "lucide-react";
import { CustomInput } from "@/components/ui/custom-input";
import { CustomTextarea } from "@/components/ui/custom-textarea";
import {
  createProduct,
  getCategories,
} from "@/service/product/product-service";
import type { CategoryInterface } from "@/service/product/product-interface";
import type { ProductType } from "@/service/product/product-interface";

export interface ProductFormPayload {
  storeId: string;
  categoryId: string;
  name: string;
  description: string;
  priceCents: number;
  productType: ProductType;
  filePath: string | null;
  stock: number | null;
  shippingAvailable: boolean;
  pickupAvailable: boolean;
  shippingFeeCents: number | null;
  pickupInstructions: string | null;
  active: boolean;
  images: File[];
}

export interface CreateProductFormProps {
  storeId: string;
  invalidateQueryKey?: readonly unknown[];
  onCancel: () => void;
  onSuccess?: (payload: ProductFormPayload) => void;
}

interface ProductFormValues {
  categoryId: string;
  name: string;
  description: string;
  productType: ProductType;
  priceCents: string;
  filePath: string;
  stock: string;
  shippingAvailable: boolean;
  pickupAvailable: boolean;
  shippingFeeCents: string;
  pickupInstructions: string;
  active: boolean;
}

const INITIAL_VALUES: ProductFormValues = {
  categoryId: "",
  name: "",
  description: "",
  productType: "DIGITAL",
  priceCents: "",
  filePath: "",
  stock: "",
  shippingAvailable: true,
  pickupAvailable: false,
  shippingFeeCents: "0",
  pickupInstructions: "",
  active: true,
};

const MAX_PRICE_CENTS = 2_147_483_647;
const MAX_PRODUCT_IMAGES = 10;
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
const ACCEPTED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

const SAFE_RELATIVE_PATH = /^(?!\/)(?!.*\.\.)[\w\-./]+$/;

const formatBRL = (cents: number): string =>
  new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format((Number.isFinite(cents) ? cents : 0) / 100);

const notBlank = (message: string) => (value: string) =>
  value.trim().length > 0 || message;

const parseNonnegativeInteger = (value: string): number => {
  if (!/^\d+$/.test(value)) return Number.NaN;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) ? parsed : Number.NaN;
};

const parsePriceCents = (value: string): number => {
  if (!/^\d+$/.test(value)) return Number.NaN;
  const cents = Number(value);
  return Number.isSafeInteger(cents) ? cents : Number.NaN;
};

const CurrencyPreview: React.FC<{
  control: Control<ProductFormValues>;
  name: "priceCents" | "shippingFeeCents";
}> = ({ control, name }) => {
  const value = useWatch({ control, name }) ?? "";
  const cents = parsePriceCents(value);

  return (
    <span
      aria-live="polite"
      className="text-sm font-bold text-cyan-300"
    >
      {formatBRL(Number.isFinite(cents) ? cents : 0)}
    </span>
  );
};

const ProductImagePreview: React.FC<{
  file: File;
  onRemove: () => void;
}> = ({ file, onRemove }) => {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    const frame = requestAnimationFrame(() => setPreviewUrl(url));
    return () => {
      cancelAnimationFrame(frame);
      URL.revokeObjectURL(url);
    };
  }, [file]);

  return (
    <div className="min-w-0">
      <div className="relative aspect-square overflow-hidden rounded-lg border border-white/10 bg-slate-900">
        {previewUrl && (
          <Image
            src={previewUrl}
            alt={file.name}
            fill
            unoptimized
            className="object-cover"
          />
        )}
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remover imagem ${file.name}`}
          className="absolute right-2 top-2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-slate-950/75 text-white transition-colors hover:bg-rose-600"
        >
          <X aria-hidden="true" className="h-4 w-4" />
        </button>
      </div>
      <p className="mt-1 truncate text-xs text-slate-400" title={file.name}>
        {file.name}
      </p>
    </div>
  );
};

const CharacterCount: React.FC<{
  control: Control<ProductFormValues>;
  name: "name" | "description";
  limit: number;
}> = ({ control, name, limit }) => {
  const value = useWatch({ control, name }) ?? "";

  return (
    <span className="text-xs font-normal tabular-nums text-slate-500">
      {value.length}/{limit}
    </span>
  );
};

export const CreateProductForm: React.FC<CreateProductFormProps> = ({
  storeId,
  invalidateQueryKey = ["products"],
  onCancel,
  onSuccess,
}) => {
  const queryClient = useQueryClient();
  const [selectedImages, setSelectedImages] = useState<File[]>([]);
  const [imageError, setImageError] = useState<string | null>(null);
  const {
    data: categories = [],
    isLoading: isLoadingCategories,
    isError: categoriesError,
  } = useQuery({
    queryKey: ["categories"],
    queryFn: getCategories,
  });

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ProductFormValues>({
    mode: "onTouched",
    defaultValues: INITIAL_VALUES,
  });
  const productType = useWatch({ control, name: "productType" }) ?? "DIGITAL";
  const shippingAvailable =
    useWatch({ control, name: "shippingAvailable" }) ?? false;
  const pickupAvailable =
    useWatch({ control, name: "pickupAvailable" }) ?? false;

  const createProductMutation = useMutation({
    mutationFn: createProduct,
    onSuccess: async (_data, variables) => {
      if (invalidateQueryKey.length > 0) {
        await queryClient.invalidateQueries({ queryKey: invalidateQueryKey });
      }
      reset();
      setSelectedImages([]);
      setImageError(null);
      onSuccess?.(variables);
    },
  });

  const { isPending, isSuccess, isError, error } = createProductMutation;

  const handleImageSelection = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const newImages = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = "";
    if (newImages.length === 0) return;

    if (selectedImages.length + newImages.length > MAX_PRODUCT_IMAGES) {
      setImageError(`Você pode selecionar até ${MAX_PRODUCT_IMAGES} imagens.`);
      return;
    }

    if (newImages.some((image) => !ACCEPTED_IMAGE_TYPES.has(image.type))) {
      setImageError("Use imagens JPEG, PNG, WebP ou AVIF.");
      return;
    }

    if (newImages.some((image) => image.size > MAX_IMAGE_SIZE_BYTES)) {
      setImageError("Cada imagem deve ter no máximo 5 MB.");
      return;
    }

    setSelectedImages((current) => [...current, ...newImages]);
    setImageError(null);
  };

  const onSubmit = (data: ProductFormValues) => {
    const isPhysical = data.productType === "PHYSICAL";
    const payload: ProductFormPayload = {
      storeId,
      categoryId: data.categoryId,
      name: data.name.trim(),
      description: data.description.trim(),
      priceCents: parsePriceCents(data.priceCents),
      productType: data.productType,
      filePath: isPhysical ? null : data.filePath.trim(),
      stock: isPhysical ? parseNonnegativeInteger(data.stock) : null,
      shippingAvailable: isPhysical && data.shippingAvailable,
      pickupAvailable: isPhysical && data.pickupAvailable,
      shippingFeeCents:
        isPhysical && data.shippingAvailable
          ? parseNonnegativeInteger(data.shippingFeeCents)
          : null,
      pickupInstructions:
        isPhysical && data.pickupAvailable
          ? data.pickupInstructions.trim()
          : null,
      active: data.active,
      images: selectedImages,
    };

    createProductMutation.mutate(payload);
  };

  const serverError = isError
    ? error instanceof Error
      ? error.message
      : "Erro ao salvar o produto. Tente novamente."
    : null;

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      aria-busy={isPending}
      className="relative space-y-5 text-slate-100"
    >
      <fieldset
        disabled={isPending}
        className="relative m-0 min-w-0 space-y-5 border-0 p-0"
      >
        <label className="block min-w-0 text-sm font-medium text-slate-200">
          Tipo de produto
          <select
            {...register("productType")}
            className="mt-2 h-11 w-full rounded-xl border border-white/15 bg-slate-900 px-3 text-sm text-white outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/20"
          >
            <option value="DIGITAL">Produto digital</option>
            <option value="PHYSICAL">Produto físico</option>
          </select>
          <span className="mt-1 block text-xs font-normal text-slate-400">
            {productType === "PHYSICAL"
              ? "Defina o estoque e as formas de entrega."
              : "Informe o arquivo disponibilizado após a compra."}
          </span>
        </label>

        <label className="block min-w-0 text-sm font-medium text-slate-200">
          Categoria
          <select
            {...register("categoryId", {
              required: "Selecione uma categoria.",
            })}
            disabled={isLoadingCategories || categoriesError}
            className="mt-2 h-11 w-full rounded-xl border border-white/15 bg-slate-900 px-3 text-sm text-white outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/20 disabled:opacity-60"
          >
            <option value="">
              {isLoadingCategories ? "Carregando categorias..." : "Selecione"}
            </option>
            {categories.map((category: CategoryInterface) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
          {errors.categoryId?.message && (
            <span role="alert" className="mt-1 block text-xs text-rose-300">
              {errors.categoryId.message}
            </span>
          )}
          {categoriesError && (
            <span role="alert" className="mt-1 block text-xs text-rose-300">
              Não foi possível carregar as categorias. Atualize a página e tente novamente.
            </span>
          )}
        </label>

        <CustomInput
          label="Nome do produto"
          icon={<Tag aria-hidden="true" className="h-4 w-4 text-indigo-400" />}
          labelAddon={
            <CharacterCount control={control} name="name" limit={120} />
          }
          placeholder="Ex.: Kit de templates para redes sociais"
          hint="Escolha um título claro que ajude o cliente a encontrar seu produto."
          maxLength={120}
          error={errors.name}
          {...register("name", {
            validate: notBlank("Informe o nome do produto."),
            maxLength: {
              value: 120,
              message: "Use no máximo 120 caracteres.",
            },
          })}
        />

        <CustomTextarea
          label="Descrição"
          icon={
            <AlignLeft
              aria-hidden="true"
              className="h-4 w-4 text-violet-400"
            />
          }
          labelAddon={
            <CharacterCount control={control} name="description" limit={1000} />
          }
          placeholder="Explique o que o cliente receberá e como isso pode ajudá-lo."
          hint="Uma boa descrição destaca o conteúdo e os benefícios do produto."
          maxLength={1000}
          rows={4}
          error={errors.description}
          {...register("description", {
            validate: notBlank("Informe a descrição do produto."),
            maxLength: {
              value: 1000,
              message: "Use no máximo 1000 caracteres.",
            },
          })}
        />

        <section className="space-y-3 rounded-xl border border-white/10 bg-white/[0.03] p-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-semibold text-slate-100">
              Imagens do produto <span className="font-normal text-slate-400">(opcional)</span>
            </p>
            <span className="shrink-0 text-xs tabular-nums text-slate-400">
              {selectedImages.length}/{MAX_PRODUCT_IMAGES}
            </span>
          </div>
          <label
            htmlFor="product-images"
            className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-white/20 px-4 py-3 text-sm font-medium text-slate-200 transition-colors hover:border-indigo-400 hover:bg-white/5"
          >
            <ImagePlus aria-hidden="true" className="h-4 w-4 text-indigo-300" />
            Selecionar imagens
          </label>
          <input
            id="product-images"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            multiple
            onChange={handleImageSelection}
            className="sr-only"
            aria-describedby="product-images-hint"
          />
          <p id="product-images-hint" className="text-xs text-slate-400">
            JPEG, PNG, WebP ou AVIF. Até 10 imagens, com no máximo 5 MB cada.
          </p>
          {imageError && (
            <p role="alert" className="text-xs font-medium text-rose-300">
              {imageError}
            </p>
          )}
          {selectedImages.length > 0 && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {selectedImages.map((file, index) => (
                <ProductImagePreview
                  key={`${file.name}-${file.lastModified}-${index}`}
                  file={file}
                  onRemove={() =>
                    setSelectedImages((current) =>
                      current.filter((_, imageIndex) => imageIndex !== index),
                    )
                  }
                />
              ))}
            </div>
          )}
        </section>

        <div className="grid min-w-0 grid-cols-1 gap-5 sm:grid-cols-2">
          <CustomInput
            label="Preço"
            icon={<Coins aria-hidden="true" className="h-4 w-4 text-cyan-400" />}
            labelAddon={
              <CurrencyPreview control={control} name="priceCents" />
            }
            type="number"
            inputMode="numeric"
            min={0}
            max={MAX_PRICE_CENTS}
            step={1}
            placeholder="Ex.: 1234"
            hint="Digite em centavos: os dois últimos dígitos são os centavos (1234 = R$ 12,34)."
            mono
            accent="cyan"
            error={errors.priceCents}
            {...register("priceCents", {
              required: "Informe o preço do produto.",
              validate: (value) => {
                const cents = parsePriceCents(value);
                if (!Number.isInteger(cents)) {
                  return "Digite um valor inteiro em centavos.";
                }
                if (cents > MAX_PRICE_CENTS) {
                  return "Valor acima do limite permitido.";
                }
                return true;
              },
            })}
          />

          {productType === "DIGITAL" ? (
            <CustomInput
              label="Caminho do arquivo"
              icon={
                <FileArchive
                  aria-hidden="true"
                  className="h-4 w-4 text-indigo-400"
                />
              }
              placeholder="files/ebook.pdf"
              hint="Use um caminho relativo, sem barra inicial."
              spellCheck={false}
              mono
              error={errors.filePath}
              {...register("filePath", {
                required: "Informe o caminho do arquivo.",
                validate: (value) =>
                  SAFE_RELATIVE_PATH.test(value.trim()) ||
                  "Use letras, números, -, _, . e /, sem '/' inicial ou '..'.",
              })}
            />
          ) : (
            <CustomInput
              label="Estoque disponível"
              icon={
                <Package
                  aria-hidden="true"
                  className="h-4 w-4 text-indigo-400"
                />
              }
              type="number"
              inputMode="numeric"
              min={0}
              max={MAX_PRICE_CENTS}
              step={1}
              placeholder="Ex.: 25"
              hint="Quantidade disponível para venda."
              error={errors.stock}
              {...register("stock", {
                required: "Informe a quantidade em estoque.",
                validate: (value) => {
                  const quantity = parseNonnegativeInteger(value);
                  if (!Number.isInteger(quantity)) {
                    return "Informe uma quantidade inteira válida.";
                  }
                  if (quantity > MAX_PRICE_CENTS) {
                    return "Quantidade acima do limite permitido.";
                  }
                  return true;
                },
              })}
            />
          )}
        </div>

        {productType === "PHYSICAL" && (
          <div className="space-y-4 rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <div>
              <p className="text-sm font-semibold text-slate-100">
                Formas de entrega
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Escolha pelo menos uma opção para o cliente.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex min-h-11 items-center gap-2 rounded-lg border border-white/10 px-3 text-sm text-slate-200">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-indigo-500"
                  {...register("shippingAvailable", {
                    validate: (_, values) =>
                      values.productType !== "PHYSICAL" ||
                      values.shippingAvailable ||
                      values.pickupAvailable ||
                      "Selecione uma forma de entrega.",
                  })}
                />
                <Truck aria-hidden="true" className="h-4 w-4 text-indigo-300" />
                Envio ao endereço
              </label>
              <label className="flex min-h-11 items-center gap-2 rounded-lg border border-white/10 px-3 text-sm text-slate-200">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-indigo-500"
                  {...register("pickupAvailable")}
                />
                <MapPin aria-hidden="true" className="h-4 w-4 text-indigo-300" />
                Retirada no local
              </label>
            </div>
            {errors.shippingAvailable?.message && (
              <p role="alert" className="text-xs text-rose-300">
                {errors.shippingAvailable.message}
              </p>
            )}

            {shippingAvailable && (
              <CustomInput
                label="Frete (em centavos)"
                labelAddon={
                  <CurrencyPreview
                    control={control}
                    name="shippingFeeCents"
                  />
                }
                icon={
                  <Truck
                    aria-hidden="true"
                    className="h-4 w-4 text-cyan-400"
                  />
                }
                type="number"
                inputMode="numeric"
                min={0}
                max={MAX_PRICE_CENTS}
                step={1}
                placeholder="Ex.: 1500"
                hint="Digite em centavos (1500 = R$ 15,00). Use 0 para frete grátis."
                mono
                error={errors.shippingFeeCents}
                {...register("shippingFeeCents", {
                  validate: (value) => {
                    if (!shippingAvailable) return true;
                    const cents = parseNonnegativeInteger(value);
                    if (!Number.isInteger(cents)) {
                      return "Informe o frete em centavos.";
                    }
                    if (cents > MAX_PRICE_CENTS) {
                      return "Frete acima do limite permitido.";
                    }
                    return true;
                  },
                })}
              />
            )}

            {pickupAvailable && (
              <CustomTextarea
                label="Local e instruções para retirada"
                icon={
                  <MapPin
                    aria-hidden="true"
                    className="h-4 w-4 text-indigo-400"
                  />
                }
                placeholder="Informe o endereço ou como combinar a retirada."
                hint="Essas instruções serão exibidas ao cliente na compra."
                rows={3}
                error={errors.pickupInstructions}
                {...register("pickupInstructions", {
                  validate: (value) =>
                    !pickupAvailable ||
                    value.trim().length > 0 ||
                    "Informe o local de retirada.",
                })}
              />
            )}
          </div>
        )}
      </fieldset>

      {serverError && (
        <p
          role="alert"
          className="rounded-xl border border-rose-400/25 bg-rose-500/10 px-4 py-3 text-sm text-rose-300"
        >
          {serverError}
        </p>
      )}

      {isSuccess && (
        <p
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-sm font-medium text-emerald-300"
        >
          <CheckCircle2 aria-hidden="true" className="h-4 w-4" />
          Produto salvo com sucesso.
        </p>
      )}

      <div className="flex flex-col-reverse gap-3 border-t border-white/10 pt-4 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={onCancel}
          disabled={isPending}
          className="inline-flex h-11 items-center justify-center rounded-xl border border-white/15 px-5 text-sm font-medium text-slate-300 transition-colors hover:bg-white/5 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={isPending}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 text-sm font-semibold text-white shadow-lg shadow-indigo-950/30 transition-colors hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending ? (
            <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />
          ) : (
            <Send aria-hidden="true" className="h-4 w-4" />
          )}
          {isPending ? "Salvando..." : "Cadastrar produto"}
        </button>
      </div>
    </form>
  );
};
