import type { NextConfig } from "next";

const config: NextConfig = {
  outputFileTracingIncludes: {"/dashboard{,/**}": ["./database/*.sql"]},
};

export default config;
