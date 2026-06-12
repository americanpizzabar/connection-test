import { auth } from "@/lib/auth";
import { toNextJsHandler } from "better-auth/next-js";

// Better Auth needs the Node.js runtime (pg / libsql are not edge-compatible).
export const runtime = "nodejs";

export const { GET, POST } = toNextJsHandler(auth);
