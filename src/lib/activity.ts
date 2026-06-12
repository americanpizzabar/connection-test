import { getDb } from "./db/client";
import { ensureTables } from "./db/init";

/** Record an entry in the activity_log table (best-effort). */
export async function logActivity(
  userId: string,
  action: string,
  detail?: string,
): Promise<void> {
  await ensureTables();
  await getDb()
    .insertInto("activity_log")
    .values({
      id: crypto.randomUUID(),
      user_id: userId,
      action,
      detail: detail ?? null,
      created_at: new Date().toISOString(),
    })
    .execute();
}
