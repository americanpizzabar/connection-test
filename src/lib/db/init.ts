import { sql } from "kysely";
import { getDb } from "./client";

/**
 * Lazily create the application tables.
 *
 * Better Auth tables are created separately via `npm run auth:migrate`. These
 * app tables use `CREATE TABLE IF NOT EXISTS` with portable column types, so a
 * single statement works against both SQLite (Turso) and Postgres (Neon).
 *
 * The promise is memoized so the DDL runs at most once per server instance.
 */
let ready: Promise<void> | null = null;

export function ensureTables(): Promise<void> {
  if (!ready) ready = createTables();
  return ready;
}

async function createTables(): Promise<void> {
  const db = getDb();

  await sql`
    create table if not exists app_item (
      id text primary key,
      user_id text not null,
      title text not null,
      content text,
      created_at text not null
    )
  `.execute(db);

  await sql`
    create table if not exists activity_log (
      id text primary key,
      user_id text not null,
      action text not null,
      detail text,
      created_at text not null
    )
  `.execute(db);

  await sql`
    create table if not exists file_object (
      id text primary key,
      user_id text not null,
      key text not null,
      filename text not null,
      content_type text,
      size integer,
      created_at text not null
    )
  `.execute(db);
}
