"use client";

import Link from "next/link";
import { Suspense } from "react";
import { parseAsString, useQueryState } from "nuqs";
import { Heart, Search, ShoppingCart } from "lucide-react";

export function StoreHeader() {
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
          <span role="img" aria-label="Favoritos">
            <Heart aria-hidden="true" className="h-5 w-5 lg:h-6 lg:w-6" />
          </span>
          <span
            role="img"
            aria-label="Carrinho, 2 itens"
            className="relative"
          >
            <ShoppingCart
              aria-hidden="true"
              className="h-5 w-5 lg:h-6 lg:w-6"
            />
            <span
              aria-hidden="true"
              className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-indigo-600 px-1 text-[10px] font-semibold leading-none text-white"
            >
              2
            </span>
          </span>
          <Link
            href="/account/orders"
            aria-label="Minha conta, João P."
            className="flex items-center gap-2 rounded-full border border-indigo-200 py-1 pl-1 pr-2 font-medium leading-none text-indigo-700 transition-colors hover:border-indigo-400 hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 sm:pr-3"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-100 text-[11px] font-semibold text-indigo-700">
              JP
            </span>
            <span className="hidden sm:inline">João P.</span>
          </Link>
        </div>
      </nav>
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
