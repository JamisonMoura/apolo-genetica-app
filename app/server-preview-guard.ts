// Defense in depth for database routes. The preview uses browser-only storage.
export function isolatedRequest() {
  return process.env.VERCEL_ENV === "preview" ||
    process.env.VERCEL_GIT_COMMIT_REF === "homologacao/cig-validacao" ||
    process.env.NEXT_PUBLIC_APOLO_HOMOLOGATION === "1";
}
export function isolationDenied() {
  return Response.json({ error: "Homologação isolada: acesso ao banco de produção bloqueado." },
    { status: 403, headers: { "Cache-Control": "no-store" } });
}
