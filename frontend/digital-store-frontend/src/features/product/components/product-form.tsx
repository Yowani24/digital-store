"use client";

import React from "react";
import { useForm, useWatch, type Control } from "react-hook-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Tag,
  AlignLeft,
  Coins,
  FileArchive,
  Send,
  CheckCircle2,
} from "lucide-react";
import { CustomInput } from "@/components/ui/custom-input";
import { CustomTextarea } from "@/components/ui/custom-textarea";
import { createProduct } from "@/service/product/product-service";

export interface ProductFormPayload {
  name: string;
  description: string;
  priceCents: number;
  filePath: string;
  active: boolean;
}

export interface CreateProductFormProps {
  invalidateQueryKey?: readonly unknown[];
  onSuccess?: (payload: ProductFormPayload) => void;
}

const INITIAL_VALUES: ProductFormPayload = {
  name: "",
  description: "",
  priceCents: 0,
  filePath: "caminhodeteste",
  active: true,
};

const MAX_PRICE_CENTS = 2_147_483_647;

const SAFE_RELATIVE_PATH = /^(?!\/)(?!.*\.\.)[\w\-./]+$/;

const formatBRL = (cents: number): string =>
  new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format((Number.isFinite(cents) ? cents : 0) / 100);

const notBlank = (message: string) => (value: string) =>
  value.trim().length > 0 || message;

const PricePreview: React.FC<{ control: Control<ProductFormPayload> }> = ({
  control,
}) => {
  const cents = useWatch({ control, name: "priceCents" });
  return (
    <span className="text-xs font-bold text-cyan-300">{formatBRL(cents)}</span>
  );
};

/* -------------------------------- Componente ------------------------------- */

export const CreateProductForm: React.FC<CreateProductFormProps> = ({
  invalidateQueryKey = ["products"],
  onSuccess,
}) => {
  const queryClient = useQueryClient();

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ProductFormPayload>({
    mode: "onTouched",
    defaultValues: INITIAL_VALUES,
  });

  const createProductMutation = useMutation({
    mutationFn: createProduct,
    onSuccess: async (_data, variables) => {
      if (invalidateQueryKey.length > 0) {
        await queryClient.invalidateQueries({ queryKey: invalidateQueryKey });
      }
      reset();
      onSuccess?.(variables);
    },
  });

  const { isPending, isSuccess, isError, error } = createProductMutation;

  const onSubmit = (data: ProductFormPayload) => {
    createProductMutation.mutate({
      name: data.name.trim(),
      description: data.description.trim(),
      priceCents: Math.trunc(data.priceCents),
      filePath: data.filePath.trim(),
      active: data.active,
    });
  };

  const serverError = isError
    ? error instanceof Error
      ? error.message
      : "Erro ao salvar o produto. Tente novamente."
    : null;

  return (
    <div className="w-full p-px">
      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        aria-busy={isPending}
        className="relative overflow-hidden bg-slate-950/95 p-2 text-slate-100"
      >
        {/* Gradiente decorativo de fundo */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full opacity-30 blur-3xl"
          style={{
            background:
              "radial-gradient(circle, rgba(99,102,241,0.7), rgba(34,211,238,0.2) 65%, transparent)",
          }}
        />

        <fieldset
          disabled={isPending}
          className="relative m-0 min-w-0 space-y-6 border-0 p-0"
        >
          {/* Cabeçalho */}
          <div className="space-y-1.5 pb-2">
            <h2
              className="bg-clip-text text-2xl font-extrabold tracking-tight text-transparent"
              style={{
                backgroundImage:
                  "linear-gradient(90deg, #ffffff 0%, #c4b5fd 55%, #67e8f9 100%)",
              }}
            >
              Novo Produto
            </h2>
            <p className="text-xs text-slate-400 sm:text-sm">
              Configure os dados, o preço em centavos e o arquivo protegido do
              produto.
            </p>
          </div>

          <CustomInput
            label="Nome (name)"
            icon={<Tag className="h-3.5 w-3.5 text-indigo-400" />}
            placeholder="Ex: Vire um vendedor de sonhos"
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
            label="Descrição (description)"
            icon={<AlignLeft className="h-3.5 w-3.5 text-violet-400" />}
            placeholder="Descreva o conteúdo do produto digital..."
            error={errors.description}
            {...register("description", {
              validate: notBlank("Informe a descrição do produto."),
              maxLength: {
                value: 1000,
                message: "Use no máximo 1000 caracteres.",
              },
            })}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <CustomInput
              label="Preço em centavos"
              icon={<Coins className="h-3.5 w-3.5 text-cyan-400" />}
              labelAddon={<PricePreview control={control} />}
              type="number"
              inputMode="numeric"
              min={0}
              step={1}
              mono
              accent="cyan"
              error={errors.priceCents}
              {...register("priceCents", {
                valueAsNumber: true,
                required: "Informe o preço em centavos.",
                min: { value: 0, message: "O preço não pode ser negativo." },
                max: {
                  value: MAX_PRICE_CENTS,
                  message: "Valor acima do limite permitido.",
                },
                validate: {
                  integer: (v) =>
                    Number.isInteger(v) ||
                    "Use um número inteiro de centavos (ex: 1755).",
                },
              })}
            />

            <CustomInput
              label="Caminho do arquivo (filePath)"
              icon={<FileArchive className="h-3.5 w-3.5 text-indigo-400" />}
              placeholder="files/curso-javascript-completo.zip"
              spellCheck={false}
              mono
              className="hidden"
              error={errors.filePath}
              {...register("filePath", {
                required: "Informe o caminho interno do arquivo.",
                pattern: {
                  value: SAFE_RELATIVE_PATH,
                  message:
                    "Use um caminho relativo (letras, números, - _ . /), sem '/' inicial e sem '..'.",
                },
              })}
            />
          </div>

          {serverError && (
            <p
              role="alert"
              className="rounded-xl border border-rose-400/25 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-400"
            >
              {serverError}
            </p>
          )}

          {/* Botão de envio com gradiente */}
          <button
            type="submit"
            style={{
              backgroundImage:
                "linear-gradient(90deg, #4f46e5 0%, #7c3aed 50%, #06b6d4 100%)",
            }}
            className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-lg text-sm font-bold text-white shadow-lg shadow-indigo-600/30 transition-all hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            {isPending ? "Salvando..." : "Salvar Produto"}
          </button>

          {isSuccess && (
            <p
              role="status"
              className="flex items-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-bold text-emerald-300"
            >
              <CheckCircle2 className="h-4 w-4" />
              Produto salvo com sucesso.
            </p>
          )}
        </fieldset>
      </form>
    </div>
  );
};
