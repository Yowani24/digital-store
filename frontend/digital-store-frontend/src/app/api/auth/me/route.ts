import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    return NextResponse.json({ user: null }, { status: 401 });
  }
  const metadata = data.user.user_metadata;
  return NextResponse.json({
    user: {
      id: data.user.id,
      email: data.user.email,
      name:
        (typeof metadata.name === "string" && metadata.name) ||
        (typeof metadata.full_name === "string" && metadata.full_name) ||
        data.user.email,
      avatarUrl:
        (typeof metadata.avatar_url === "string" && metadata.avatar_url) ||
        null,
    },
  });
}
