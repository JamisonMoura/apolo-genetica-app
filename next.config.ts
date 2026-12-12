import type { NextConfig } from "next";

const isolated = process.env.VERCEL_ENV === "preview" ||
  process.env.VERCEL_GIT_COMMIT_REF === "homologacao/cig-validacao" ||
  process.env.NEXT_PUBLIC_APOLO_HOMOLOGATION === "1";
const nextConfig: NextConfig = {
  env: { NEXT_PUBLIC_APOLO_HOMOLOGATION: isolated ? "1" : "0" },
};

export default nextConfig;
