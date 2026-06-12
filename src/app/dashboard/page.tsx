import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { getDbProvider } from "@/lib/db/client";
import DashboardClient from "./dashboard-client";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <DashboardClient
      user={{ name: user.name, email: user.email }}
      provider={getDbProvider()}
    />
  );
}
