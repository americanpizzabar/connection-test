"use client";

import { createAuthClient } from "better-auth/react";

/**
 * Browser-side Better Auth client. With no `baseURL` it talks to the same
 * origin the app is served from, which is what we want on both localhost and
 * Vercel.
 */
export const authClient = createAuthClient();

export const { signIn, signUp, signOut, useSession } = authClient;
