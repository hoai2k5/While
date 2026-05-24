import { defineConfig } from "drizzle-kit";
import { loadEnvConfig } from "@next/env";

loadEnvConfig(process.cwd());

export default defineConfig({
  dialect: "postgresql",
  schema: "./lib/db/schema",
  out: "./migrations",
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
});