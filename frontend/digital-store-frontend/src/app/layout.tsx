import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import { StoreHeader } from "@/components/store-header";
import { StoreFooter } from "@/components/store-footer";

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
      <body className="flex min-h-dvh flex-col bg-slate-50">
        <Providers>
          <NuqsAdapter>
            <StoreHeader />
            <main className="flex-1">{children}</main>
            <StoreFooter />
          </NuqsAdapter>
        </Providers>
      </body>
    </html>
  );
}
