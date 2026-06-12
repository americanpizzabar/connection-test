"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { signOut } from "@/lib/auth-client";

type Item = {
  id: string;
  title: string;
  content: string | null;
  created_at: string;
};

type FileObject = {
  id: string;
  filename: string;
  content_type: string | null;
  size: number | null;
  created_at: string;
  url: string;
};

const PROVIDER_LABELS: Record<string, string> = {
  turso: "Turso (libSQL / SQLite)",
  neon: "Neon (Postgres)",
};

export default function DashboardClient({
  user,
  provider,
}: {
  user: { name: string; email: string };
  provider: string;
}) {
  const router = useRouter();
  const [items, setItems] = useState<Item[]>([]);
  const [files, setFiles] = useState<FileObject[]>([]);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    const [itemsRes, filesRes] = await Promise.all([
      fetch("/api/items"),
      fetch("/api/files"),
    ]);
    if (itemsRes.ok) setItems((await itemsRes.json()).items);
    if (filesRes.ok) setFiles((await filesRes.json()).files);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function addItem(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setBusy(true);
    setError(null);
    const res = await fetch("/api/items", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, content }),
    });
    setBusy(false);
    if (!res.ok) {
      setError((await res.json()).error ?? "保存に失敗しました");
      return;
    }
    setTitle("");
    setContent("");
    load();
  }

  async function deleteItem(id: string) {
    await fetch(`/api/items/${id}`, { method: "DELETE" });
    load();
  }

  async function uploadFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setError(null);
    const form = new FormData();
    form.append("file", file);
    const res = await fetch("/api/files", { method: "POST", body: form });
    setBusy(false);
    if (fileInput.current) fileInput.current.value = "";
    if (!res.ok) {
      setError((await res.json()).error ?? "アップロードに失敗しました");
      return;
    }
    load();
  }

  async function deleteFile(id: string) {
    await fetch(`/api/files/${id}`, { method: "DELETE" });
    load();
  }

  async function onSignOut() {
    await signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-8 px-6 py-10">
      <header className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold">ダッシュボード</h1>
          <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
            {user.name}（{user.email}）／ DB:{" "}
            <span className="font-medium">
              {PROVIDER_LABELS[provider] ?? provider}
            </span>
          </p>
        </div>
        <button
          onClick={onSignOut}
          className="rounded-lg border border-neutral-300 px-4 py-2 text-sm hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-800"
        >
          ログアウト
        </button>
      </header>

      {error && (
        <p className="rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
          {error}
        </p>
      )}

      {/* ---------- DB read/write: items ---------- */}
      <section className="flex flex-col gap-4">
        <h2 className="text-lg font-semibold">アイテム（DB 読み書き）</h2>
        <form
          onSubmit={addItem}
          className="flex flex-col gap-3 rounded-xl border border-neutral-200 p-4 dark:border-neutral-800"
        >
          <input
            placeholder="タイトル"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="rounded-lg border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-900"
          />
          <textarea
            placeholder="内容（任意）"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={2}
            className="rounded-lg border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-900"
          />
          <button
            type="submit"
            disabled={busy}
            className="self-start rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700 disabled:opacity-50 dark:bg-white dark:text-neutral-900"
          >
            追加
          </button>
        </form>

        <ul className="flex flex-col gap-2">
          {items.length === 0 && (
            <li className="text-sm text-neutral-500">まだアイテムがありません。</li>
          )}
          {items.map((item) => (
            <li
              key={item.id}
              className="flex items-start justify-between gap-4 rounded-lg border border-neutral-200 px-4 py-3 dark:border-neutral-800"
            >
              <div>
                <p className="font-medium">{item.title}</p>
                {item.content && (
                  <p className="text-sm text-neutral-600 dark:text-neutral-400">
                    {item.content}
                  </p>
                )}
              </div>
              <button
                onClick={() => deleteItem(item.id)}
                className="text-sm text-red-600 hover:underline"
              >
                削除
              </button>
            </li>
          ))}
        </ul>
      </section>

      {/* ---------- R2: files ---------- */}
      <section className="flex flex-col gap-4">
        <h2 className="text-lg font-semibold">ファイル（Cloudflare R2）</h2>
        <input
          ref={fileInput}
          type="file"
          onChange={uploadFile}
          disabled={busy}
          className="text-sm"
        />
        <p className="text-xs text-neutral-500">
          このエンドポイント経由のアップロードは最大 4MB です。
        </p>

        <ul className="flex flex-col gap-2">
          {files.length === 0 && (
            <li className="text-sm text-neutral-500">
              まだファイルがありません。
            </li>
          )}
          {files.map((file) => (
            <li
              key={file.id}
              className="flex items-center justify-between gap-4 rounded-lg border border-neutral-200 px-4 py-3 dark:border-neutral-800"
            >
              <a
                href={file.url}
                target="_blank"
                rel="noreferrer"
                className="truncate font-medium underline"
              >
                {file.filename}
              </a>
              <div className="flex items-center gap-3 text-sm text-neutral-500">
                {file.size != null && (
                  <span>{(file.size / 1024).toFixed(1)} KB</span>
                )}
                <button
                  onClick={() => deleteFile(file.id)}
                  className="text-red-600 hover:underline"
                >
                  削除
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
