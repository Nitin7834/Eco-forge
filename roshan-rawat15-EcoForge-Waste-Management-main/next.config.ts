import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  env: {
    DATABASE_URL: process.env.DATABASE_URL,
    WEB_AUTH_CLIENT_ID: process.env.WEB_AUTH_CLIENT_ID,
    GEMINI_API_KEY: process.env.
    NEXT_PUBLIC_GEMINI_API_KEY,
    GOOGLE_MAPS_API_KEY: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY,
  }
};

export default nextConfig;
