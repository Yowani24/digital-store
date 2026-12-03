import { NextResponse } from "next/server";
import { getSafeNext } from "@/lib/auth/redirects";
import {
  createSupabaseServerClient,
  getSiteUrl,
} from "@/lib/supabase/server";

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  const safeNext = getSafeNext(
    body && typeof body === "object" && "next" in body
      ? body.next
      : undefined,
  );
  const callback = new URL("/auth/callback", getSiteUrl());
  callback.searchParams.set("next", safeNext);

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: callback.toString() },
  });
  if (error || !data.url) {
    return NextResponse.json(
      { message: "Não foi possível iniciar o acesso com Google." },
      { status: 400 },
    );
  }
  return NextResponse.json({ url: data.url });
}
