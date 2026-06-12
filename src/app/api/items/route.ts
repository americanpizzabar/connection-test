import { NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { ensureTables } from "@/lib/db/init";
import { getCurrentUser } from "@/lib/session";
import { logActivity } from "@/lib/activity";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/items — list the current user's items
export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await ensureTables();
  const items = await getDb()
    .selectFrom("app_item")
    .selectAll()
    .where("user_id", "=", user.id)
    .orderBy("created_at", "desc")
    .execute();

  return NextResponse.json({ items });
}

// POST /api/items — create an item
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    title?: string;
    content?: string;
  };
  const title = body.title?.trim();
  if (!title) {
    return NextResponse.json({ error: "title is required" }, { status: 400 });
  }

  await ensureTables();
  const item = {
    id: crypto.randomUUID(),
    user_id: user.id,
    title,
    content: body.content?.trim() || null,
    created_at: new Date().toISOString(),
  };
  await getDb().insertInto("app_item").values(item).execute();
  await logActivity(user.id, "item.create", title);

  return NextResponse.json({ item }, { status: 201 });
}
