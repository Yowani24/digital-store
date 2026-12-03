import { NextResponse } from "next/server";
import { loginSchema } from "@/lib/auth/schemas";
import { getSafeNext } from "@/lib/auth/redirects";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { message: parsed.error.issues[0]?.message ?? "Dados inválidos." },
      { status: 400 },
    );
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    return NextResponse.json(
      { message: "Não foi possível entrar. Confira seus dados e a confirmação do e-mail." },
      { status: 401 },
    );
  }

  return NextResponse.json({
    redirectTo: getSafeNext(
      (body as { next?: unknown }).next,
      "/account/orders",
    ),
  });
}
