import type { NextConfig } from "next";

const config: NextConfig = {
  // The dev server logs request paths, and reporter links carry a private token.
  logging: { incomingRequests: false },
};

export default config;
