import { NextResponse } from "next/server";
import { emailSchemaBody } from "@/lib/auth/schemas";
import {
  createSupabaseServerClient,
  getSiteUrl,
} from "@/lib/supabase/server";

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  const parsed = emailSchemaBody.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { message: parsed.error.issues[0]?.message ?? "Informe um e-mail válido." },
      { status: 400 },
    );
  }

  const redirectTo = new URL("/auth/callback", getSiteUrl());
  redirectTo.searchParams.set("next", "/redefinir-senha");
  const supabase = await createSupabaseServerClient();
  await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: redirectTo.toString(),
  });
  return NextResponse.json({
    message: "Se houver uma conta para este e-mail, enviaremos as instruções.",
  });
}
