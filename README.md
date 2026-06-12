# Multi-DB Test WebApp

ログイン認証後に、**複数のデータベース（Turso / Neon を選択可能）** と
**Cloudflare R2** を使ってデータの読み書き・ファイル保存を試すためのテスト用
Web アプリです。

## 構成

| レイヤー | 採用技術 | 役割 |
| --- | --- | --- |
| ホスティング / API | **Vercel** + Next.js (App Router) | フロント配信 & サーバーレス API |
| 認証 | **Better Auth** | パスワード認証・セッション管理 |
| データベース | **Turso (libSQL/SQLite)** または **Neon (Postgres)** | ユーザー情報・アプリデータ・操作ログ |
| ファイルストレージ | **Cloudflare R2** | 画像・動画などのバイナリ保存 |
| CI/CD | **GitHub Actions** | 型チェック・Lint・ビルド |

```
ユーザー → Vercel（Next.js）
Vercel → Better Auth（認証）→ Turso / Neon（ユーザー情報）
Vercel → Turso / Neon（アプリデータ読み書き）
Vercel → Cloudflare R2（画像・動画）
GitHub → Vercel（自動デプロイ）
```

### データベースの切り替え

`DATABASE_PROVIDER` 環境変数だけで Turso と Neon を切り替えられます。
アプリのクエリは [Kysely](https://kysely.dev/) を介して書かれているため、
**コードを変更せずに**両方のバックエンドで同じロジックが動きます。

| `DATABASE_PROVIDER` | バックエンド | 必要な環境変数 |
| --- | --- | --- |
| `turso` (既定) | libSQL / SQLite | `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN` |
| `neon` | Postgres | `DATABASE_URL`（Neon の pooled 接続文字列） |

## ローカル開発

### 1. 依存関係のインストール

```bash
npm install
```

### 2. 環境変数の設定

```bash
cp .env.example .env.local
```

`.env.local` を編集します。最低限、`BETTER_AUTH_SECRET` と利用する DB の
接続情報を設定してください。

```bash
# シークレットの生成例
openssl rand -base64 32
```

### 3. 認証テーブルの作成（DB ごとに 1 回）

Better Auth の CLI が、選択中の DB に user/session/account/verification
テーブルを作成します。`DATABASE_PROVIDER` を読み取って正しい DB に対して実行
されます。

```bash
npm run auth:migrate
```

> アプリ独自のテーブル（`app_item` / `activity_log` / `file_object`）は
> 初回アクセス時に `CREATE TABLE IF NOT EXISTS` で自動作成されるため、
> 追加のマイグレーションは不要です。

### 4. 起動

```bash
npm run dev
# http://localhost:3000
```

## 各サービスのセットアップ

### Turso

```bash
turso db create multi-db-test
turso db show multi-db-test --url        # → TURSO_DATABASE_URL
turso db tokens create multi-db-test     # → TURSO_AUTH_TOKEN
```

### Neon

1. [Neon](https://neon.tech) でプロジェクトを作成
2. ダッシュボードの **Pooled connection** 文字列を `DATABASE_URL` に設定
3. `DATABASE_PROVIDER=neon` に変更

### Cloudflare R2

1. R2 でバケットを作成
2. **R2 API トークン**を発行し、Access Key ID / Secret を取得
3. 以下を設定:
   - `R2_ACCOUNT_ID` … Cloudflare のアカウント ID
   - `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY`
   - `R2_BUCKET` … バケット名
   - `R2_PUBLIC_URL`（任意）… 公開バケット/カスタムドメインの URL。
     未設定の場合は有効期限付きの署名付き URL でファイルを配信します。

> このアプリのアップロード API はサーバー経由のため、Vercel の制限により
> 1 ファイル最大約 4MB です。大きな動画を扱う場合は R2 への
> 署名付き PUT（presigned PUT）方式に切り替えてください。

## Vercel へのデプロイ

1. このリポジトリを Vercel にインポート（フレームワークは自動検出）
2. Project Settings → **Environment Variables** に `.env.example` の各キーを設定
   - `BETTER_AUTH_URL` には本番 URL（例 `https://your-app.vercel.app`）を設定
3. GitHub に push すると Vercel が自動でデプロイします
4. 本番 DB に対して一度 `npm run auth:migrate` を実行して認証テーブルを作成

## CI

`.github/workflows/ci.yml` が push / PR ごとに以下を実行します。

- `npm run typecheck`（TypeScript 型チェック）
- `npm run lint`（ESLint）
- `npm run build`（本番ビルド）

## ディレクトリ構成

```
src/
├─ app/
│  ├─ page.tsx                  # ランディング（アクティブ DB を表示）
│  ├─ login/ , signup/          # 認証フォーム
│  ├─ dashboard/                # ログイン必須ページ（DB 読み書き + R2）
│  └─ api/
│     ├─ auth/[...all]/         # Better Auth エンドポイント
│     ├─ items/                 # アプリデータの CRUD（DB）
│     └─ files/                 # ファイルのアップロード/一覧/削除（R2）
└─ lib/
   ├─ auth.ts , auth-client.ts  # Better Auth サーバー/クライアント
   ├─ session.ts , activity.ts  # セッション取得・操作ログ
   ├─ r2.ts                     # Cloudflare R2（S3 互換）
   └─ db/
      ├─ client.ts              # Turso/Neon の切り替え（Kysely dialect）
      ├─ schema.ts              # アプリテーブル定義
      └─ init.ts                # アプリテーブルの自動作成
```
