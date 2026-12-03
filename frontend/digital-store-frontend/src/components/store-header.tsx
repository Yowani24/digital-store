"use client";

import Link from "next/link";
import { Suspense, useEffect, useRef, useState } from "react";
import { parseAsString, useQueryState } from "nuqs";
import { Keyboard, Layers, Search, Sparkles, Store } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";

const SEARCH_SUGGESTIONS = [
  {
    label: "UI Kit SaaS Pro",
    tag: "Digital",
    icon: Layers,
    iconClassName: "text-[#4F46E5]",
  },
  {
    label: "Teclado Mecânico Compacto",
    tag: "Físico",
    icon: Keyboard,
    iconClassName: "text-emerald-600",
  },
  {
    label: "Templates E-commerce",
    tag: "Coleção",
    icon: Sparkles,
    iconClassName: "text-amber-500",
  },
] as const;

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

  const displayName = userQuery.data?.name || "Minha conta";
  const initials =
    displayName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "MC";

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/95 backdrop-blur">
      <nav
        aria-label="Navegação principal"
        className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8"
      >
        <Link href="/" className="flex shrink-0 items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#4F46E5] text-xs font-extrabold tracking-tight text-white shadow-sm shadow-indigo-200">
            DS
          </span>
          <span className="text-lg font-bold tracking-tight text-[#4F46E5]">
            DigitalStore
          </span>
        </Link>

        <Suspense fallback={<SearchPlaceholder />}>
          <HeaderSearch />
        </Suspense>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
          <Link
            href="/#explorar"
            className="hidden rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100/70 hover:text-slate-900 sm:inline-flex sm:text-sm"
          >
            Explorar
          </Link>
          <Link
            href="/seller"
            className="hidden items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100/70 hover:text-slate-900 sm:inline-flex sm:text-sm"
          >
            <Store aria-hidden="true" className="h-3.5 w-3.5 text-slate-500" />
            Vender
          </Link>
          <div className="hidden h-5 w-px bg-slate-200 sm:block" />

          {userQuery.data ? (
            <>
              <Link
                href="/account/orders"
                title={
                  userQuery.data.name ?? userQuery.data.email ?? "Minha conta"
                }
                className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50/70 py-1 pr-3 pl-1.5 text-xs font-bold tracking-wide text-[#4F46E5] transition-colors hover:bg-indigo-100/70"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#4F46E5] text-[10px] font-bold text-white">
                  {initials}
                </span>
                <span className="max-w-32 truncate">{displayName}</span>
              </Link>
              <button
                type="button"
                onClick={signOut}
                className="rounded-lg px-2 py-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-slate-900 sm:text-sm"
              >
                Sair
              </button>
            </>
          ) : (
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50/70 px-3.5 py-1.5 text-xs font-bold tracking-wide text-[#4F46E5] transition-colors hover:bg-indigo-100/70"
            >
              Entrar
            </Link>
          )}
        </div>
      </nav>

      <Suspense fallback={<MobileSearchPlaceholder />}>
        <MobileHeaderSearch />
      </Suspense>

      {signOutError && (
        <p
          role="alert"
          className="mx-auto max-w-7xl px-4 pb-2 text-right text-xs text-rose-700"
        >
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
      className="mx-4 hidden h-9 max-w-lg flex-1 items-center rounded-lg border border-slate-200/70 bg-slate-100/90 px-9 text-xs text-slate-400 md:flex sm:text-sm"
    >
      O que você procura hoje?
    </div>
  );
}

function MobileSearchPlaceholder() {
  return (
    <div aria-hidden="true" className="px-4 pb-3 md:hidden">
      <div className="h-9 w-full rounded-lg border border-slate-200/70 bg-slate-100 px-9 py-2 text-xs text-slate-400">
        O que você procura hoje?
      </div>
    </div>
  );
}

function HeaderSearch() {
  const [searchQuery, setSearchQuery] = useQueryState(
    "q",
    parseAsString.withDefault(""),
  );
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        inputRef.current?.focus();
        setDropdownOpen(true);
      } else if (event.key === "Escape") {
        setDropdownOpen(false);
      }
    }

    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setDropdownOpen(false);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative mx-4 hidden max-w-lg flex-1 md:flex"
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setDropdownOpen(false);
        }}
        autoComplete="off"
        className="relative w-full"
      >
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
        />
        <input
          ref={inputRef}
          aria-label="Buscar produtos"
          type="text"
          value={searchQuery}
          onFocus={() => setDropdownOpen(true)}
          onChange={(event) => setSearchQuery(event.target.value)}
          autoComplete="off"
          placeholder="O que você procura hoje?"
          className="w-full rounded-lg border border-slate-200/70 bg-slate-100/90 py-2 pr-14 pl-9 text-xs text-slate-800 placeholder-slate-400 transition-all hover:bg-slate-100 focus:border-[#4F46E5] focus:bg-white focus:ring-2 focus:ring-indigo-500/10 focus:outline-none sm:text-sm"
        />
        <kbd className="pointer-events-none absolute top-1/2 right-2.5 hidden -translate-y-1/2 items-center rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-400 lg:inline-flex">
          ⌘K
        </kbd>
      </form>

      {dropdownOpen && (
        <div className="absolute top-full right-0 left-0 z-40 mt-1.5 rounded-lg border border-slate-200/90 bg-white p-2 shadow-lg">
          <p className="px-2.5 py-1 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
            Sugestões rápidas
          </p>
          {SEARCH_SUGGESTIONS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  setSearchQuery(item.label);
                  setDropdownOpen(false);
                }}
                className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs text-slate-700 transition-colors hover:bg-slate-50"
              >
                <span className="flex items-center gap-2">
                  <Icon
                    aria-hidden="true"
                    className={`h-3.5 w-3.5 ${item.iconClassName}`}
                  />
                  {item.label}
                </span>
                <span className="text-slate-400">{item.tag}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function MobileHeaderSearch() {
  const [searchQuery, setSearchQuery] = useQueryState(
    "q",
    parseAsString.withDefault(""),
  );

  return (
    <div className="px-4 pb-3 md:hidden">
      <form
        onSubmit={(event) => event.preventDefault()}
        autoComplete="off"
        className="relative w-full"
      >
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
        />
        <input
          aria-label="Buscar produtos"
          type="text"
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)}
          autoComplete="off"
          placeholder="O que você procura hoje?"
          className="w-full rounded-lg border border-slate-200/70 bg-slate-100 py-2 pr-4 pl-9 text-xs text-slate-800 placeholder-slate-400 transition-all focus:border-[#4F46E5] focus:bg-white focus:outline-none"
        />
      </form>
    </div>
  );
}
