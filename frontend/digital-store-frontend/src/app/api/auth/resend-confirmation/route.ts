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

  const callback = new URL("/auth/callback", getSiteUrl());
  callback.searchParams.set("next", "/account/orders");
  const supabase = await createSupabaseServerClient();
  await supabase.auth.resend({
    type: "signup",
    email: parsed.data.email,
    options: { emailRedirectTo: callback.toString() },
  });
  return NextResponse.json({
    message: "Se o e-mail precisar de confirmação, enviaremos uma nova mensagem.",
  });
}
