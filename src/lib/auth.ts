import { betterAuth } from "better-auth";
import { createDialect, getDbType } from "./db/client";

/**
 * Better Auth server instance.
 *
 * The auth store lives in the *same* database the user selected (Turso or
 * Neon): we hand Better Auth a Kysely dialect plus the matching `type`, and it
 * manages the user/session/account/verification tables itself. Run the Better
 * Auth CLI once per database to create those tables:
 *
 *   npm run auth:migrate
 */
export const auth = betterAuth({
  database: {
    dialect: createDialect(),
    type: getDbType(),
  },
  // Falls back to an insecure placeholder so `next build` never throws when the
  // secret is absent. ALWAYS set BETTER_AUTH_SECRET in real environments.
  secret: process.env.BETTER_AUTH_SECRET ?? "INSECURE_DEV_SECRET_CHANGE_ME",
  baseURL: process.env.BETTER_AUTH_URL,
  emailAndPassword: {
    enabled: true,
  },
});
