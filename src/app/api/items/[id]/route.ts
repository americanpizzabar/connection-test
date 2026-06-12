import { NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { ensureTables } from "@/lib/db/init";
import { getCurrentUser } from "@/lib/session";
import { logActivity } from "@/lib/activity";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// DELETE /api/items/:id — delete one of the current user's items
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
  const result = await getDb()
    .deleteFrom("app_item")
    .where("id", "=", id)
    .where("user_id", "=", user.id)
    .executeTakeFirst();

  if (!result.numDeletedRows) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  await logActivity(user.id, "item.delete", id);

  return NextResponse.json({ ok: true });
}
