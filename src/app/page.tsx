import Link from "next/link";
import { getDbProvider } from "@/lib/db/client";

export const dynamic = "force-dynamic";

const PROVIDER_LABELS: Record<string, string> = {
  turso: "Turso (libSQL / SQLite)",
  neon: "Neon (Postgres)",
};

export default function Home() {
  const provider = getDbProvider();

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center gap-8 px-6 py-16">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">
          Multi-DB Test WebApp
        </h1>
        <p className="mt-3 text-neutral-600 dark:text-neutral-400">
          ログイン認証後に、複数データベース（Turso / Neon）と Cloudflare R2 を
          使って読み書きを試すテスト用アプリです。
        </p>
      </div>

      <dl className="grid gap-3 rounded-xl border border-neutral-200 bg-white p-5 text-sm dark:border-neutral-800 dark:bg-neutral-900">
        <div className="flex justify-between">
          <dt className="text-neutral-500">認証</dt>
          <dd className="font-medium">Better Auth (email + password)</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-neutral-500">アクティブDB</dt>
          <dd className="font-medium">
            {PROVIDER_LABELS[provider] ?? provider}
          </dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-neutral-500">ファイルストレージ</dt>
          <dd className="font-medium">Cloudflare R2</dd>
        </div>
      </dl>

      <div className="flex gap-3">
        <Link
          href="/login"
          className="rounded-lg bg-neutral-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-neutral-700 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
        >
          ログイン
        </Link>
        <Link
          href="/signup"
          className="rounded-lg border border-neutral-300 px-5 py-2.5 text-sm font-medium hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-800"
        >
          新規登録
        </Link>
        <Link
          href="/dashboard"
          className="rounded-lg border border-neutral-300 px-5 py-2.5 text-sm font-medium hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-800"
        >
          ダッシュボード
        </Link>
      </div>
    </main>
  );
}
