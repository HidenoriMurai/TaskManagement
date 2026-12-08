# 開発の手順

[← README に戻る](../README.md)

関連: [技術スタック](tech-stack.md) / [API](api.md) / [Git と GitHub のルール](../CLAUDE.md)

- [必要なもの](#必要なもの)
- [起動する](#起動する)
- [テストデータを入れる](#テストデータを入れる)
- [API を呼ぶ](#api-を呼ぶ)
- [データベースを操作する](#データベースを操作する)
- [テストとチェック](#テストとチェック)
- [Claude Code で起動する](#claude-code-で起動する)

## 必要なもの

Docker Desktop、Java 25、Node.js 24 が必要です。詳しい版は[技術スタック](tech-stack.md)にあります。

この文書のコマンドは、リポジトリの一番上のフォルダで実行します。

## 起動する

使うポートは決まっています。画面の中継先などがこの番号を前提にしているので、変えないでください。

| もの | 場所 |
|---|---|
| 画面 (フロントエンド) | http://127.0.0.1:5173 |
| API (バックエンド) | http://127.0.0.1:8080 |
| データベース | `127.0.0.1:5432` |

### 1. データベース

先に Docker Desktop を起動しておきます。

```bash
docker compose up -d --wait
```

### 2. バックエンド

```bash
cd backend && ./gradlew bootRun
```

初回の起動で、テーブルの作成とラベル 6 色の登録が自動で行われます。

別のターミナルで次を実行し、`db` の `status` が `UP` なら、データベースに接続できています。

```bash
curl http://127.0.0.1:8080/actuator/health
```

### 3. フロントエンド

バックエンドを起動したまま、別のターミナルで実行します。最初の 1 回は、先に部品をインストールします。

```bash
npm --prefix frontend install
```

```bash
npm --prefix frontend run dev
```

ブラウザで http://127.0.0.1:5173 を開くと、ボード一覧が表示されます。

バックエンドとフロントエンドは、`Ctrl + C` で止まります。

### ポートが使用中の場合

8080 と 5173 を使っているプログラムを止めます。**そのポートを使っているものは、別のプロジェクトのサーバーでも止まります。**

```bash
python3 -I .claude/hooks/port_guard.py backend frontend
```

## テストデータを入れる

**ボード、リスト、タスクをすべて削除してから**、テストデータを入れます。残したいデータがある場合は実行しないでください。バックエンドを一度起動して、テーブルを作った後に実行します。

```bash
docker compose exec -T db psql -U taskmanagement -v ON_ERROR_STOP=1 -1 < backend/src/test/resources/sample-data.sql
```

内容は [`sample-data.sql`](../backend/src/test/resources/sample-data.sql) で確認できます。

## API を呼ぶ

バックエンドを起動し、テストデータを入れた後に実行します。

```bash
curl http://127.0.0.1:8080/api/boards
```

```bash
curl http://127.0.0.1:8080/api/boards/1
```

```bash
curl http://127.0.0.1:8080/api/lists/1/cards
```

```bash
curl http://127.0.0.1:8080/api/cards/3
```

返る内容は [API の仕様](api.md)にあります。

## データベースを操作する

### 中を見る

```bash
docker compose exec db psql -U taskmanagement
```

`\dt` でテーブルの一覧を表示し、`\q` で終了します。

### 止める

データは残ります。

```bash
docker compose stop
```

`docker compose down -v` は、データもすべて削除します。

## テストとチェック

### バックエンド

テスト用の PostgreSQL が自動で起動するので、Docker Desktop の起動が必要です。開発用のデータは変わりません。

```bash
cd backend && ./gradlew test
```

### フロントエンド

テスト、コードチェック、整形の確認、ビルドの順です。

```bash
npm --prefix frontend test
```

```bash
npm --prefix frontend run lint
```

```bash
npm --prefix frontend run format:check
```

```bash
npm --prefix frontend run build
```

## Claude Code で起動する

「サーバーを起動して」と頼むか、`/dev-servers` を実行します。ポートが使用中なら自動で空けてから起動します。手順は [`.claude/skills/dev-servers/SKILL.md`](../.claude/skills/dev-servers/SKILL.md) にあります。
