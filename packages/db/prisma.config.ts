import { config } from "dotenv";
config({ path: "../../.env" }); // single root .env (existing env vars win, e.g. in Docker)
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations", seed: "tsx prisma/seed.ts" },
  datasource: { url: env("DATABASE_URL") },
});
