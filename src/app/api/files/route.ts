import { NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { ensureTables } from "@/lib/db/init";
import { getCurrentUser } from "@/lib/session";
import { uploadToR2, resolveFileUrl } from "@/lib/r2";
import { logActivity } from "@/lib/activity";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Vercel serverless functions cap the request body at ~4.5 MB. For larger
// media you would switch to presigned PUT uploads straight to R2.
const MAX_BYTES = 4 * 1024 * 1024;

// GET /api/files — list the current user's uploaded files (with view URLs)
export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await ensureTables();
  const rows = await getDb()
    .selectFrom("file_object")
    .selectAll()
    .where("user_id", "=", user.id)
    .orderBy("created_at", "desc")
    .execute();

  const files = await Promise.all(
    rows.map(async (row) => ({
      ...row,
      url: await resolveFileUrl(row.key),
    })),
  );

  return NextResponse.json({ files });
}

// POST /api/files — upload a file to Cloudflare R2 (multipart/form-data)
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "file is required" }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json(
      { error: "file too large (max 4MB via this endpoint)" },
      { status: 413 },
    );
  }

  const safeName = file.name.replace(/[^\w.\-]+/g, "_");
  const key = `${user.id}/${Date.now()}-${safeName}`;
  const bytes = Buffer.from(await file.arrayBuffer());

  await uploadToR2(key, bytes, file.type || undefined);

  await ensureTables();
  const record = {
    id: crypto.randomUUID(),
    user_id: user.id,
    key,
    filename: file.name,
    content_type: file.type || null,
    size: file.size,
    created_at: new Date().toISOString(),
  };
  await getDb().insertInto("file_object").values(record).execute();
  await logActivity(user.id, "file.upload", file.name);

  return NextResponse.json(
    { file: { ...record, url: await resolveFileUrl(key) } },
    { status: 201 },
  );
}
