import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type RouteContext = { params: Promise<{ path: string[] }> };

function isPublicGet(method: string, path: string[]) {
  if (method !== "GET") return false;
  if (path.length === 1 && path[0] === "categories") return true;
  if (path[0] === "product") {
    return (
      path.length === 1 ||
      (path.length === 3 &&
        path[1] === "analytics" &&
        ["best-selling", "top-rated"].includes(path[2])) ||
      (path.length === 2 && Boolean(path[1])) ||
      (path.length === 3 &&
        ["related", "reviews"].includes(path[2]))
    );
  }
  return (
    path[0] === "stores" &&
    path[1] === "public" &&
    (path.length === 3 || path.length === 4)
  );
}

async function forward(request: NextRequest, context: RouteContext) {
  const { path } = await context.params;
  const backendUrl = (
    process.env.BACKEND_API_URL ??
    process.env.NEXT_PUBLIC_API_URL ??
    "http://localhost:4000"
  ).replace(/\/+$/, "");
  const target = `${backendUrl}/${path.map(encodeURIComponent).join("/")}${request.nextUrl.search}`;

  const headers = new Headers();
  if (!isPublicGet(request.method, path)) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.getSession();
    if (error || !data.session?.access_token) {
      return NextResponse.json(
        { message: "Authentication required" },
        { status: 401 },
      );
    }
    headers.set("authorization", `Bearer ${data.session.access_token}`);
  }

  const contentType = request.headers.get("content-type");
  const accept = request.headers.get("accept");
  if (contentType) headers.set("content-type", contentType);
  if (accept) headers.set("accept", accept);

  let response: Response;
  try {
    response = await fetch(target, {
      method: request.method,
      headers,
      body:
        request.method === "GET" || request.method === "HEAD"
          ? undefined
          : await request.arrayBuffer(),
      cache: "no-store",
    });
  } catch {
    return NextResponse.json(
      { message: "The API server is unavailable." },
      { status: 502 },
    );
  }

  const responseHeaders = new Headers();
  const backendContentType = response.headers.get("content-type");
  if (backendContentType) {
    responseHeaders.set("content-type", backendContentType);
  }
  responseHeaders.set("cache-control", "no-store");
  return new NextResponse(
    response.status === 204 ? null : await response.arrayBuffer(),
    { status: response.status, headers: responseHeaders },
  );
}

export const GET = forward;
export const POST = forward;
export const PUT = forward;
export const PATCH = forward;
export const DELETE = forward;
