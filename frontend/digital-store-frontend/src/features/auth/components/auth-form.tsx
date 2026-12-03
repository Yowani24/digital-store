"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  emailSchemaBody,
  loginSchema,
  passwordSchema,
  signupSchema,
} from "@/lib/auth/schemas";

type AuthMode =
  | "login"
  | "signup"
  | "forgot"
  | "reset"
  | "confirm";

const headings: Record<AuthMode, { title: string; description: string }> = {
  login: {
    title: "Entre na sua conta",
    description: "Acesse seus pedidos e continue de onde parou.",
  },
  signup: {
    title: "Crie sua conta",
    description: "Comece como comprador. Você poderá solicitar uma loja depois.",
  },
  forgot: {
    title: "Recuperar senha",
    description: "Enviaremos instruções se houver uma conta com esse e-mail.",
  },
  reset: {
    title: "Defina uma nova senha",
    description: "Escolha uma senha com pelo menos 8 caracteres.",
  },
  confirm: {
    title: "Confirme seu e-mail",
    description: "Informe seu e-mail para reenviarmos a mensagem de confirmação.",
  },
};

const endpoints: Record<AuthMode, string> = {
  login: "/api/auth/login",
  signup: "/api/auth/signup",
  forgot: "/api/auth/forgot-password",
  reset: "/api/auth/reset-password",
  confirm: "/api/auth/resend-confirmation",
};

function getSchema(mode: Exclude<AuthMode, "reset">) {
  if (mode === "login") return loginSchema;
  if (mode === "signup") return signupSchema;
  return emailSchemaBody;
}

export function AuthForm({ mode }: { mode: AuthMode }) {
  const searchParams = useSearchParams();
  const next = searchParams.get("next") ?? undefined;
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [isPending, setIsPending] = useState(false);
  const [isGooglePending, setIsGooglePending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");

    const formData = new FormData(event.currentTarget);
    const input = Object.fromEntries(formData.entries());
    if (mode === "reset" && input.password !== input.confirmPassword) {
      setError("As senhas não coincidem.");
      return;
    }

    if (mode === "reset") {
      const parsed = passwordSchema.safeParse({ password: input.password });
      if (!parsed.success) {
        setError(parsed.error.message || "Senha inválida.");
        return;
      }
      input.password = parsed.data.password;
    } else {
      const parsed = getSchema(mode).safeParse(input);
      if (!parsed.success) {
        setError(parsed.error.issues[0]?.message ?? "Confira os dados informados.");
        return;
      }
    }

    if ((mode === "login" || mode === "signup") && next) {
      input.next = next;
    }

    setIsPending(true);
    try {
      const response = await fetch(endpoints[mode], {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(input),
      });
      const data = (await response.json()) as {
        message?: string;
        redirectTo?: string;
      };
      if (!response.ok) {
        setError(data.message ?? "Não foi possível concluir a solicitação.");
        return;
      }
      if (data.redirectTo) {
        window.location.assign(data.redirectTo);
        return;
      }
      setMessage(data.message ?? "Solicitação concluída.");
    } catch {
      setError("Não foi possível conectar. Tente novamente.");
    } finally {
      setIsPending(false);
    }
  }

  async function startGoogle() {
    setError("");
    setIsGooglePending(true);
    try {
      const response = await fetch("/api/auth/google", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ next }),
      });
      const data = (await response.json()) as { message?: string; url?: string };
      if (!response.ok || !data.url) {
        setError(data.message ?? "Não foi possível iniciar o acesso com Google.");
        return;
      }
      window.location.assign(data.url);
    } catch {
      setError("Não foi possível conectar. Tente novamente.");
    } finally {
      setIsGooglePending(false);
    }
  }

  const heading = headings[mode];
  const callbackError = searchParams.get("error") === "callback";

  return (
    <section className="mx-auto w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <header className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          {heading.title}
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          {heading.description}
        </p>
      </header>

      {callbackError && (
        <p role="alert" className="mb-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">
          Não foi possível validar o link de acesso. Tente novamente.
        </p>
      )}
      {error && (
        <p role="alert" className="mb-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="mb-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">
          {message}
        </p>
      )}

      <form className="space-y-4" onSubmit={handleSubmit}>
        {mode === "signup" && (
          <label className="block text-sm font-medium text-slate-700">
            Nome
            <input
              name="name"
              type="text"
              autoComplete="name"
              required
              minLength={2}
              className="mt-1 h-11 w-full rounded-lg border border-slate-300 px-3 text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </label>
        )}

        {(mode === "login" || mode === "signup" || mode === "forgot" || mode === "confirm") && (
          <label className="block text-sm font-medium text-slate-700">
            E-mail
            <input
              name="email"
              type="email"
              autoComplete="email"
              required
              className="mt-1 h-11 w-full rounded-lg border border-slate-300 px-3 text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </label>
        )}

        {(mode === "login" || mode === "signup") && (
          <label className="block text-sm font-medium text-slate-700">
            Senha
            <input
              name="password"
              type="password"
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              required
              minLength={mode === "signup" ? 8 : undefined}
              className="mt-1 h-11 w-full rounded-lg border border-slate-300 px-3 text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </label>
        )}

        {mode === "reset" && (
          <>
            <label className="block text-sm font-medium text-slate-700">
              Nova senha
              <input
                name="password"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                className="mt-1 h-11 w-full rounded-lg border border-slate-300 px-3 text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Confirme a nova senha
              <input
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                className="mt-1 h-11 w-full rounded-lg border border-slate-300 px-3 text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </label>
          </>
        )}

        <button
          type="submit"
          disabled={isPending || isGooglePending}
          className="h-11 w-full rounded-lg bg-indigo-600 px-4 font-semibold text-white transition-colors hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60"
        >
          {isPending ? "Aguarde..." : submitLabel(mode)}
        </button>
      </form>

      {(mode === "login" || mode === "signup") && (
        <>
          <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
            <span className="h-px flex-1 bg-slate-200" />
            ou
            <span className="h-px flex-1 bg-slate-200" />
          </div>
          <button
            type="button"
            onClick={startGoogle}
            disabled={isPending || isGooglePending}
            className="h-11 w-full rounded-lg border border-slate-300 bg-white px-4 font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60"
          >
            {isGooglePending ? "Conectando..." : "Continuar com o Google"}
          </button>
        </>
      )}

      <footer className="mt-6 flex flex-col gap-3 text-sm text-slate-600">
        {mode === "login" && (
          <>
            <Link href="/esqueci-senha" className="font-medium text-indigo-600 hover:text-indigo-800">
              Esqueci minha senha
            </Link>
            <p>
              Ainda não tem conta?{" "}
              <Link href="/cadastro" className="font-semibold text-indigo-600 hover:text-indigo-800">
                Cadastre-se
              </Link>
            </p>
            <Link href="/confirmar-email" className="font-medium text-indigo-600 hover:text-indigo-800">
              Reenviar confirmação de e-mail
            </Link>
          </>
        )}
        {mode === "signup" && (
          <p>
            Já tem conta?{" "}
            <Link href="/login" className="font-semibold text-indigo-600 hover:text-indigo-800">
              Entrar
            </Link>
          </p>
        )}
        {(mode === "forgot" || mode === "reset" || mode === "confirm") && (
          <Link href="/login" className="font-semibold text-indigo-600 hover:text-indigo-800">
            Voltar para entrar
          </Link>
        )}
      </footer>
    </section>
  );
}

function submitLabel(mode: AuthMode) {
  if (mode === "login") return "Entrar";
  if (mode === "signup") return "Criar conta";
  if (mode === "forgot") return "Enviar instruções";
  if (mode === "reset") return "Salvar nova senha";
  return "Reenviar confirmação";
}
