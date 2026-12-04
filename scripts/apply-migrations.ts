import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { neon } from "@neondatabase/serverless";

/**
 * Apply the SQL files in ./drizzle/ through the Neon HTTP driver.
 *
 * Why this exists: `drizzle-kit push` needs a live Postgres (TCP)
 * connection, which is blocked from this VM — its push silently does
 * nothing here. On Kaung's laptop `npm run db:push` works normally;
 * on the VM use `npm run db:apply` instead.
 *
 * Usage: generate first (`npx drizzle-kit generate`), then run this.
 */
function loadEnv() {
  if (process.env.DATABASE_URL) return;
  const envPath = resolve(process.cwd(), ".env.local");
  if (existsSync(envPath)) {
    for (const line of readFileSync(envPath, "utf8").split("\n")) {
      const match = line.match(/^\s*([A-Z_]+)=(.*)$/);
      if (match && !process.env[match[1]]) {
        process.env[match[1]] = match[2].trim().replace(/^["']|["']$/g, "");
      }
    }
  }
}

async function main() {
  loadEnv();
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not set (expected in .env.local)");
  }
  const sql = neon(process.env.DATABASE_URL);
  const dir = resolve(process.cwd(), "drizzle");
  const files = readdirSync(dir)
    .filter((f) => f.endsWith(".sql"))
    .sort();
  if (files.length === 0) {
    console.log("No migration files in ./drizzle — run `npx drizzle-kit generate` first.");
    return;
  }
  for (const file of files) {
    const text = readFileSync(join(dir, file), "utf8");
    const statements = text
      .split("--> statement-breakpoint")
      .map((s) => s.trim())
      .filter(Boolean);
    for (const stmt of statements) {
      await sql.query(stmt);
    }
    console.log(`Applied ${file} (${statements.length} statements)`);
  }
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Apply failed:", err);
    process.exit(1);
  });
