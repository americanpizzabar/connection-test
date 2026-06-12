import { NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { ensureTables } from "@/lib/db/init";
import { getCurrentUser } from "@/lib/session";
import { deleteFromR2 } from "@/lib/r2";
import { logActivity } from "@/lib/activity";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// DELETE /api/files/:id — remove a file from R2 and its DB record
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  await ensureTables();
  const db = getDb();
  const row = await db
    .selectFrom("file_object")
    .selectAll()
    .where("id", "=", id)
    .where("user_id", "=", user.id)
    .executeTakeFirst();

  if (!row) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  await deleteFromR2(row.key);
  await db.deleteFrom("file_object").where("id", "=", id).execute();
  await logActivity(user.id, "file.delete", row.filename);

  return NextResponse.json({ ok: true });
}
