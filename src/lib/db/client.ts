import { Kysely, PostgresDialect, type Dialect } from "kysely";
import { LibsqlDialect } from "@libsql/kysely-libsql";
import { Pool } from "pg";
import type { Database } from "./schema";

/**
 * Database provider switching.
 *
 * The app supports two interchangeable backends, selected at runtime via the
 * `DATABASE_PROVIDER` environment variable:
 *   - "turso" -> libSQL / SQLite   (Better Auth `type: "sqlite"`)
 *   - "neon"  -> Postgres          (Better Auth `type: "postgres"`)
 *
 * Both backends are queried through Kysely, so the same application query code
 * runs unchanged against either database.
 */
export type DbProvider = "turso" | "neon";
export type DbType = "sqlite" | "postgres";

export function getDbProvider(): DbProvider {
  const raw = (process.env.DATABASE_PROVIDER ?? "").toLowerCase();
  if (["neon", "postgres", "pg"].includes(raw)) return "neon";
  if (["turso", "libsql", "sqlite"].includes(raw)) return "turso";
  // Fall back to inference from the connection string if not set explicitly.
  if (process.env.DATABASE_URL?.startsWith("postgres")) return "neon";
  return "turso";
}

/** Better Auth's `database.type` value for the active provider. */
export function getDbType(): DbType {
  return getDbProvider() === "neon" ? "postgres" : "sqlite";
}

/**
 * Build a *fresh* Kysely dialect for the active provider.
 *
 * A new dialect (and therefore a new connection pool / client) is created per
 * call so that the application Kysely instance and Better Auth's internal
 * Kysely instance do not share — and double-manage — the same pool.
 *
 * Constructing a dialect here never opens a network connection; that happens
 * lazily on the first query. This keeps `next build` working without live
 * database credentials.
 */
export function createDialect(): Dialect {
  if (getDbProvider() === "neon") {
    return new PostgresDialect({
      pool: new Pool({
        connectionString: process.env.DATABASE_URL,
        max: 5,
      }),
    });
  }
  return new LibsqlDialect({
    // `file:local.db` is only ever used as a build-time placeholder; real
    // deployments always provide TURSO_DATABASE_URL.
    url: process.env.TURSO_DATABASE_URL ?? "file:local.db",
    authToken: process.env.TURSO_AUTH_TOKEN,
  });
}

let _db: Kysely<Database> | null = null;

/** Singleton Kysely instance for application data. */
export function getDb(): Kysely<Database> {
  if (!_db) {
    _db = new Kysely<Database>({ dialect: createDialect() });
  }
  return _db;
}
