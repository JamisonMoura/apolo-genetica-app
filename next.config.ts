import type { NextConfig } from "next";

const isolated = process.env.VERCEL_ENV === "preview" ||
  process.env.VERCEL_GIT_COMMIT_REF === "homologacao/cig-validacao" ||
  process.env.NEXT_PUBLIC_APOLO_HOMOLOGATION === "1";
const nextConfig: NextConfig = {
  env: { NEXT_PUBLIC_APOLO_HOMOLOGATION: isolated ? "1" : "0" },
  // Browser defense in depth: preview must not connect directly to production
  // (including an accidental future fetch that bypasses appFetch).
  async headers() {
    if (!isolated) return [];
    return [{ source: "/:path*", headers: [
      { key: "Content-Security-Policy", value: "connect-src 'self'; form-action 'self'; object-src 'none'; base-uri 'self'" },
    ] }];
  },
};

export default nextConfig;
