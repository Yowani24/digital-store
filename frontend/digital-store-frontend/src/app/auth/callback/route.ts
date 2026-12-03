import { NextRequest, NextResponse } from "next/server";
import { getSafeNext } from "@/lib/auth/redirects";
import {
  createSupabaseServerClient,
} from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  if (!code) {
    return NextResponse.redirect(new URL("/login?error=callback", request.url));
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    return NextResponse.redirect(new URL("/login?error=callback", request.url));
  }

  const destination = getSafeNext(
    request.nextUrl.searchParams.get("next"),
    "/account/orders",
  );
  return NextResponse.redirect(new URL(destination, request.url));
}
