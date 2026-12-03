"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { parseAsString, useQueryState } from "nuqs";
import { Search, Store } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";

export function StoreHeader() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const [signOutError, setSignOutError] = useState("");
  const userQuery = useQuery({
    queryKey: ["auth-user"],
    queryFn: async () => {
      const response = await fetch("/api/auth/me", { cache: "no-store" });
      if (!response.ok) return null;
      const result = (await response.json()) as {
        user: { name: string | null; email: string | undefined };
      };
      return result.user;
    },
    retry: false,
    staleTime: 60_000,
  });

  async function signOut() {
    setSignOutError("");
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) {
        setSignOutError("Não foi possível encerrar a sessão.");
        return;
      }
      await queryClient.invalidateQueries({ queryKey: ["auth-user"] });
      router.replace("/");
    } catch {
      setSignOutError("Não foi possível conectar para encerrar a sessão.");
    }
  }

  return (
    <header className="sticky top-0 z-30 border-b border-slate-100 bg-white">
      <nav
        aria-label="Navegação principal"
        className="mx-auto grid min-h-[70px] w-full max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-3 px-4 py-3 sm:px-5 md:flex md:h-[70px] md:min-h-0 md:gap-4 md:px-7 md:py-0 lg:gap-7"
      >
        <Link
          href="/"
          className="flex min-w-0 shrink-0 items-center gap-2 font-bold tracking-tight text-indigo-600"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-sm font-bold text-white">
            DS
          </span>
          <span className="hidden whitespace-nowrap text-[21px] sm:inline">
            DigitalStore
          </span>
        </Link>

        <Suspense fallback={<SearchPlaceholder />}>
          <HeaderSearch />
        </Suspense>

        <div className="flex shrink-0 items-center gap-3 text-sm text-slate-600 md:gap-3 lg:gap-4 lg:text-base">
          <Link
            href="/#explorar"
            className="hidden transition-colors hover:text-indigo-600 md:inline"
          >
            Explorar
          </Link>
          <Link
            href="/seller"
            className="hidden items-center gap-1.5 transition-colors hover:text-indigo-600 sm:inline-flex"
          >
            <Store aria-hidden="true" className="h-4 w-4" />
            Vender
          </Link>
          {userQuery.data ? (
            <>
              <Link
                href="/account/orders"
                className="max-w-32 truncate rounded-full border border-indigo-200 px-3 py-2 font-medium leading-none text-indigo-700 transition-colors hover:border-indigo-400 hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"
                title={userQuery.data.name ?? userQuery.data.email ?? "Minha conta"}
              >
                {userQuery.data.name || "Minha conta"}
              </Link>
              <button
                type="button"
                onClick={signOut}
                className="text-sm font-medium text-slate-600 transition-colors hover:text-rose-700"
              >
                Sair
              </button>
            </>
          ) : (
            <Link
              href="/login"
              className="rounded-full border border-indigo-200 px-3 py-2 font-medium leading-none text-indigo-700 transition-colors hover:border-indigo-400 hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"
            >
              Entrar
            </Link>
          )}
        </div>
      </nav>
      {signOutError && (
        <p role="alert" className="mx-auto max-w-7xl px-4 pb-2 text-right text-xs text-rose-700">
          {signOutError}
        </p>
      )}
    </header>
  );
}

function SearchPlaceholder() {
  return (
    <div
      aria-hidden="true"
      className="relative col-span-2 row-start-2 h-10 w-full min-w-0 rounded-full bg-slate-100 md:col-auto md:row-auto md:max-w-[642px] md:flex-1"
    >
      <Search className="absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
      <span className="absolute left-11 top-1/2 -translate-y-1/2 text-sm text-slate-400 sm:text-base">
        O que você procura hoje?
      </span>
    </div>
  );
}

function HeaderSearch() {
  const [searchQuery, setSearchQuery] = useQueryState(
    "q",
    parseAsString.withDefault(""),
  );

  return (
    <label className="relative col-span-2 row-start-2 min-w-0 w-full md:col-auto md:row-auto md:max-w-[642px] md:flex-1">
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400"
      />
      <input
        aria-label="Buscar produtos"
        type="search"
        value={searchQuery}
        onChange={(event) => setSearchQuery(event.target.value)}
        placeholder="O que você procura hoje?"
        className="h-10 w-full rounded-full bg-slate-100 pl-11 pr-4 text-sm text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-200 sm:text-base"
      />
    </label>
  );
}
