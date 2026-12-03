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

type AuthMode = "login" | "signup" | "forgot" | "reset" | "confirm";

const headings: Record<AuthMode, { title: string; description: string }> = {
  login: {
    title: "Entre na sua conta",
    description: "Acesse seus pedidos e continue de onde parou.",
  },
  signup: {
    title: "Crie sua conta",
    description:
      "Comece como comprador. Você poderá solicitar uma loja depois.",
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
    description:
      "Informe seu e-mail para reenviarmos a mensagem de confirmação.",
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

function GoogleIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 shrink-0">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.5-1.14 2.77-2.4 3.62v3.01h3.88c2.27-2.09 3.54-5.17 3.54-8.87z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.01c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.26v3.1C3.23 21.31 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.28c-.24-.72-.38-1.49-.38-2.28s.14-1.56.38-2.28V6.62H1.26A11.97 11.97 0 0 0 0 12c0 1.93.46 3.76 1.26 5.38l4.02-3.1z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.23 2.69 1.26 6.62l4.02 3.1c.95-2.85 3.6-4.97 6.72-4.97z"
      />
    </svg>
  );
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
        setError(
          parsed.error.issues[0]?.message ?? "Confira os dados informados.",
        );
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
      const data = (await response.json()) as {
        message?: string;
        url?: string;
      };
      if (!response.ok || !data.url) {
        setError(
          data.message ?? "Não foi possível iniciar o acesso com Google.",
        );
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
    <section className="mx-auto w-full max-w-md rounded-lg border border-slate-200/90 bg-white p-6 shadow-xs sm:p-8">
      <header className="mb-6">
        <span className="inline-flex items-center rounded-full border border-indigo-100 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
          DigitalStore
        </span>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
          {heading.title}
        </h1>
        <p className="mt-1.5 text-sm leading-6 text-slate-500">
          {heading.description}
        </p>
      </header>

      {callbackError && (
        <p
          role="alert"
          className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700"
        >
          Não foi possível validar o link de acesso. Tente novamente.
        </p>
      )}
      {error && (
        <p
          role="alert"
          className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700"
        >
          {error}
        </p>
      )}
      {message && (
        <p
          role="status"
          className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm font-medium text-emerald-800"
        >
          {message}
        </p>
      )}

      <form className="space-y-4" onSubmit={handleSubmit}>
        {mode === "signup" && (
          <label className="block text-xs font-semibold text-slate-700 sm:text-sm">
            Nome
            <input
              name="name"
              type="text"
              autoComplete="off"
              placeholder="Seu nome completo"
              required
              minLength={2}
              className="mt-1.5 h-11 w-full rounded-lg border border-slate-200 bg-slate-50/60 px-3.5 text-sm font-normal text-slate-900 placeholder:text-slate-400 transition-colors hover:bg-slate-50 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/15 focus:outline-none"
            />
          </label>
        )}

        {(mode === "login" ||
          mode === "signup" ||
          mode === "forgot" ||
          mode === "confirm") && (
          <label className="block text-xs font-semibold text-slate-700 sm:text-sm">
            E-mail
            <input
              name="email"
              type="email"
              autoComplete="off"
              placeholder="voce@exemplo.com"
              required
              className="mt-1.5 h-11 w-full rounded-lg border border-slate-200 bg-slate-50/60 px-3.5 text-sm font-normal text-slate-900 placeholder:text-slate-400 transition-colors hover:bg-slate-50 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/15 focus:outline-none"
            />
          </label>
        )}

        {(mode === "login" || mode === "signup") && (
          <label className="block text-xs font-semibold text-slate-700 sm:text-sm">
            Senha
            <input
              name="password"
              type="password"
              autoComplete="off"
              placeholder={
                mode === "signup" ? "Mínimo de 8 caracteres" : "Sua senha"
              }
              required
              minLength={mode === "signup" ? 8 : undefined}
              className="mt-1.5 h-11 w-full rounded-lg border border-slate-200 bg-slate-50/60 px-3.5 text-sm font-normal text-slate-900 placeholder:text-slate-400 transition-colors hover:bg-slate-50 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/15 focus:outline-none"
            />
          </label>
        )}

        {mode === "reset" && (
          <>
            <label className="block text-xs font-semibold text-slate-700 sm:text-sm">
              Nova senha
              <input
                name="password"
                type="password"
                autoComplete="off"
                placeholder="Mínimo de 8 caracteres"
                required
                minLength={8}
                className="mt-1.5 h-11 w-full rounded-lg border border-slate-200 bg-slate-50/60 px-3.5 text-sm font-normal text-slate-900 placeholder:text-slate-400 transition-colors hover:bg-slate-50 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/15 focus:outline-none"
              />
            </label>
            <label className="block text-xs font-semibold text-slate-700 sm:text-sm">
              Confirme a nova senha
              <input
                name="confirmPassword"
                type="password"
                autoComplete="off"
                placeholder="Repita a nova senha"
                required
                minLength={8}
                className="mt-1.5 h-11 w-full rounded-lg border border-slate-200 bg-slate-50/60 px-3.5 text-sm font-normal text-slate-900 placeholder:text-slate-400 transition-colors hover:bg-slate-50 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/15 focus:outline-none"
              />
            </label>
          </>
        )}

        <button
          type="submit"
          disabled={isPending || isGooglePending}
          className="h-11 w-full rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white shadow-2xs transition-colors hover:bg-indigo-700 focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-wait disabled:opacity-60"
        >
          {isPending ? "Aguarde..." : submitLabel(mode)}
        </button>
      </form>

      {(mode === "login" || mode === "signup") && (
        <>
          <div className="my-5 flex items-center gap-3 text-xs font-medium text-slate-400">
            <span className="h-px flex-1 bg-slate-200" />
            ou
            <span className="h-px flex-1 bg-slate-200" />
          </div>
          <button
            type="button"
            onClick={startGoogle}
            disabled={isPending || isGooglePending}
            className="inline-flex h-11 w-full items-center justify-center gap-2.5 rounded-lg border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 shadow-2xs transition-colors hover:border-slate-300 hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-wait disabled:opacity-60"
          >
            <GoogleIcon />
            <span>
              {isGooglePending ? "Conectando..." : "Continuar com o Google"}
            </span>
          </button>
        </>
      )}

      <footer className="mt-6 flex flex-col gap-2.5 border-t border-slate-100 pt-5 text-xs text-slate-600 sm:text-sm">
        {mode === "login" && (
          <>
            <Link
              href="/esqueci-senha"
              className="font-semibold text-indigo-600 transition-colors hover:text-indigo-700 hover:underline"
            >
              Esqueci minha senha
            </Link>
            <p>
              Ainda não tem conta?{" "}
              <Link
                href="/cadastro"
                className="font-semibold text-indigo-600 transition-colors hover:text-indigo-700 hover:underline"
              >
                Cadastre-se
              </Link>
            </p>
            <Link
              href="/confirmar-email"
              className="font-medium text-slate-500 transition-colors hover:text-slate-800 hover:underline"
            >
              Reenviar confirmação de e-mail
            </Link>
          </>
        )}
        {mode === "signup" && (
          <p>
            Já tem conta?{" "}
            <Link
              href="/login"
              className="font-semibold text-indigo-600 transition-colors hover:text-indigo-700 hover:underline"
            >
              Entrar
            </Link>
          </p>
        )}
        {(mode === "forgot" || mode === "reset" || mode === "confirm") && (
          <Link
            href="/login"
            className="font-semibold text-indigo-600 transition-colors hover:text-indigo-700 hover:underline"
          >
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
