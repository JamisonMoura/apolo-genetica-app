import { NextRequest, NextResponse } from "next/server";

// Preview must never forward data requests to the production Supabase.
// The certificate parser and read-only private snapshot do not access production.
export function proxy(request: NextRequest) {
  const isolated = process.env.VERCEL_ENV === "preview" ||
    process.env.VERCEL_GIT_COMMIT_REF === "homologacao/cig-validacao" ||
    process.env.NEXT_PUBLIC_APOLO_HOMOLOGATION === "1";
  if (!isolated) return NextResponse.next();
  if ((request.nextUrl.pathname === "/api/cig-import" && request.method === "POST") ||
      (request.nextUrl.pathname === "/api/homologation-seed" && request.method === "GET")) {
    return NextResponse.next();
  }
  return NextResponse.json(
    { error: "Homologação isolada: acesso ao banco de produção bloqueado." },
    { status: 403, headers: { "Cache-Control": "no-store" } }
  );
}
export const config = { matcher: "/api/:path*" };
