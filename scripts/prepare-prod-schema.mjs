// Vercel/CI build hook: swap the local SQLite schema for the Postgres one
// so `prisma generate` + `prisma db push` target PostgreSQL in production,
// while local development keeps the SQLite schema untouched.
//
// A fresh CI checkout always has the SQLite schema.prisma, so overwriting
// it with the Postgres variant is idempotent per-build.
import { copyFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const prodSchema = join(root, "prisma", "schema.postgres.prisma");
const activeSchema = join(root, "prisma", "schema.prisma");

copyFileSync(prodSchema, activeSchema);
console.log("prepare-prod-schema: switched schema.prisma to PostgreSQL provider.");
