/**
 * Kysely table definitions for *application* data.
 *
 * Better Auth manages its own tables (user, session, account, verification)
 * via the Better Auth CLI — those are intentionally not modeled here.
 *
 * Every column uses portable types (TEXT ids/timestamps, INTEGER sizes) so the
 * exact same DDL and queries work on both SQLite (Turso) and Postgres (Neon).
 */

export interface AppItemTable {
  id: string;
  user_id: string;
  title: string;
  content: string | null;
  created_at: string;
}

export interface ActivityLogTable {
  id: string;
  user_id: string;
  action: string;
  detail: string | null;
  created_at: string;
}

export interface FileObjectTable {
  id: string;
  user_id: string;
  key: string;
  filename: string;
  content_type: string | null;
  size: number | null;
  created_at: string;
}

export interface Database {
  app_item: AppItemTable;
  activity_log: ActivityLogTable;
  file_object: FileObjectTable;
}
