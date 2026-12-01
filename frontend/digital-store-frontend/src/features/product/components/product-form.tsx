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
  LoaderCircle,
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
  onCancel: () => void;
  onSuccess?: (payload: ProductFormPayload) => void;
}

interface ProductFormValues {
  name: string;
  description: string;
  priceCents: string;
  filePath: string;
  active: boolean;
}

const INITIAL_VALUES: ProductFormValues = {
  name: "",
  description: "",
  priceCents: "",
  filePath: "",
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

const parsePriceCents = (value: string): number => {
  if (!/^\d+$/.test(value)) return Number.NaN;
  const cents = Number(value);
  return Number.isSafeInteger(cents) ? cents : Number.NaN;
};

const PricePreview: React.FC<{ control: Control<ProductFormValues> }> = ({
  control,
}) => {
  const value = useWatch({ control, name: "priceCents" }) ?? "";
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
  invalidateQueryKey = ["products"],
  onCancel,
  onSuccess,
}) => {
  const queryClient = useQueryClient();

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

  const onSubmit = (data: ProductFormValues) => {
    const payload: ProductFormPayload = {
      name: data.name.trim(),
      description: data.description.trim(),
      priceCents: parsePriceCents(data.priceCents),
      filePath: data.filePath.trim(),
      active: data.active,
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

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <CustomInput
            label="Preço"
            icon={<Coins aria-hidden="true" className="h-4 w-4 text-cyan-400" />}
            labelAddon={<PricePreview control={control} />}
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
        </div>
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
