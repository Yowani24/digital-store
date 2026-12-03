import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST() {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signOut();
  if (error) {
    return NextResponse.json(
      { message: "Não foi possível encerrar a sessão. Tente novamente." },
      { status: 500 },
    );
  }
  return new NextResponse(null, { status: 204 });
}
