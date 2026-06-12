import { headers } from "next/headers";
import { auth } from "./auth";

/**
 * Resolve the current Better Auth session from request headers.
 * Returns `null` when the visitor is not authenticated.
 */
export async function getCurrentUser() {
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user ?? null;
}
