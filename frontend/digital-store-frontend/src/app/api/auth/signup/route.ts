import { NextResponse } from "next/server";
import { signupSchema } from "@/lib/auth/schemas";
import { getSafeNext } from "@/lib/auth/redirects";
import {
  createSupabaseServerClient,
  getSiteUrl,
} from "@/lib/supabase/server";

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  const parsed = signupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { message: parsed.error.issues[0]?.message ?? "Dados inválidos." },
      { status: 400 },
    );
  }

  const supabase = await createSupabaseServerClient();
  const safeNext = getSafeNext(
    (body as { next?: unknown }).next,
    "/account/orders",
  );
  const callback = new URL("/auth/callback", getSiteUrl());
  callback.searchParams.set("next", safeNext);
  const { error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { name: parsed.data.name },
      emailRedirectTo: callback.toString(),
    },
  });

  if (error) {
    return NextResponse.json(
      { message: "Não foi possível concluir o cadastro. Confira os dados e tente novamente." },
      { status: 400 },
    );
  }

  return NextResponse.json({ redirectTo: "/confirmar-email" });
}
