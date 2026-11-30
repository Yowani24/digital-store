import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import { ShoppingBag, Sparkles } from "lucide-react";
import { NuqsAdapter } from "nuqs/adapters/next/app";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "Loja Digital", template: "%s | Loja Digital" },
  description: "Cursos e e-books para aprender no seu ritmo.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex h-dvh flex-col overflow-hidden">
        <Providers>
          <NuqsAdapter>
            <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-[#070913]/80 backdrop-blur-xl">
              <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-linear-to-br from-indigo-500 via-violet-500 to-cyan-400 p-px shadow-lg shadow-indigo-500/20">
                    <div className="w-full h-full rounded-[11px] bg-[#0c1021] flex items-center justify-center">
                      <ShoppingBag className="w-4 h-4 text-indigo-400" />
                    </div>
                  </div>
                  <span className="font-bold text-base sm:text-lg tracking-tight bg-linear-to-br from-white via-slate-100 to-slate-400 bg-clip-text text-transparent">
                    DigitalStore
                  </span>
                </div>

                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-linear-to-r from-indigo-500/15 to-purple-500/15 text-indigo-300 border border-indigo-400/25">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                  <p className="flex items-center gap-2">
                    <span className="hidden md:flex">Desafio técnico:</span>
                    <span>João da Costa</span>
                  </p>
                </div>
              </div>
            </header>

            <main className="min-h-0 flex-1 overflow-y-auto scrollBarStyles">
              <div className="mx-auto w-full max-w-6xl p-2">{children}</div>
            </main>
          </NuqsAdapter>
        </Providers>
      </body>
    </html>
  );
}
