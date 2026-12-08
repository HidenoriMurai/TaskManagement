# TaskManagement

Trello 風のタスク管理アプリです。内容は[要件定義書](docs/requirements.md)にまとめています。

## 開発の進め方

変更は、Issue を作る → ブランチを作る → PR を出す → マージする、の順で進めます。`main` への直接プッシュはできません。ブランチ名などの詳しいルールは [CLAUDE.md](CLAUDE.md) にあります。

## 開発環境の動かし方

Docker Desktop と Java 25、Node.js 24 が必要です。コマンドは、このフォルダ (リポジトリの一番上) で実行します。

### 1. データベースを起動する

先に Docker Desktop を起動しておきます。

```bash
docker compose up -d --wait
```

### 2. バックエンドを起動する

```bash
cd backend && ./gradlew bootRun
```

初回の起動で、テーブルの作成とラベル 6 色の登録が自動で行われます。止める時は `Ctrl + C` を押します。

### 3. 接続を確認する

バックエンドを起動したまま、別のターミナルで実行します。`db` の `status` が `UP` なら接続できています。

```bash
curl http://127.0.0.1:8080/actuator/health
```

### 4. テストデータを入れて API を呼ぶ

**ボード、リスト、タスクをすべて削除してから**、テストデータを入れます。残したいデータがある場合は実行しないでください。バックエンドを一度起動して、テーブルを作った後に実行します。

```bash
docker compose exec -T db psql -U taskmanagement -v ON_ERROR_STOP=1 -1 < backend/src/test/resources/sample-data.sql
```

バックエンドを起動したまま、タスクを取得します。

```bash
curl http://127.0.0.1:8080/api/lists/1/cards
```

```bash
curl http://127.0.0.1:8080/api/cards/3
```

API の仕様は [docs/api.md](docs/api.md) にあります。

### 5. 画面を表示する

バックエンドを起動したまま、別のターミナルで実行します。最初の 1 回は、先に部品をインストールします。

```bash
npm --prefix frontend install
```

```bash
npm --prefix frontend run dev
```

ブラウザで http://127.0.0.1:5173 を開くと、ボード一覧が表示されます。今は表示だけで、追加や編集はできません。

### データベースの中を見る

```bash
docker compose exec db psql -U taskmanagement
```

`\dt` でテーブルの一覧を表示し、`\q` で終了します。

### データベースを止める

データは残ります。

```bash
docker compose stop
```

`docker compose down -v` は、データもすべて削除します。

## テスト

テスト用の PostgreSQL が自動で起動するので、Docker Desktop の起動が必要です。開発用のデータは変わりません。

```bash
cd backend && ./gradlew test
```

フロントエンドは、テストのほかに、コードチェック、整形の確認、ビルドができます。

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
