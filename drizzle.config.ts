import { defineConfig } from "drizzle-kit";

// Only used for `drizzle-kit generate`. Wrangler applies the migrations.
export default defineConfig({
  schema: "./src/lib/db/schema.ts",
  out: "./src/lib/db/migrations",
  dialect: "sqlite",
});
