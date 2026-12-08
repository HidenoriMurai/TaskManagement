# TaskManagement

自分のタスクをカード (札) の形で並べて、状況をひと目で分かるようにする、Trello 風のタスク管理アプリです。個人開発を通して、Web アプリ開発を一通り学ぶことを目的にしています。

[現在の状況](#現在の状況) ・ [はじめる](#はじめる) ・ [構成](#構成) ・ [API](#api) ・ [ドキュメント](#ドキュメント) ・ [開発の進め方](#開発の進め方)

![ボード画面。「未着手」「作業中」「完了」の列に、タスクのカードが並んでいる](docs/images/board-screen.jpg)

*テストデータを表示したボード画面*

- 自分一人が、自分の PC の中だけで使います (ログインはありません)
- ボード → リスト → タスクの 3 段階で整理します
- タスクには、ラベル (6 色)、優先度、期限、説明文を持たせます

## 現在の状況

今は**表示、追加、変更、並べ替え、削除**ができます。

| 機能 | 状況 |
|---|---|
| ボード一覧の表示 | ✅ できる |
| ボード画面の表示 (リストとタスク) | ✅ できる |
| タスクのラベル、優先度、期限の表示 | ✅ できる |
| ボード、リスト、タスクの追加 | ✅ できる |
| ボード名、リスト名の変更 | ✅ できる |
| タスク詳細の画面と編集 | ✅ できる |
| ドラッグ＆ドロップでの並べ替えと移動 | ✅ できる |
| 削除と、削除の確認 | ✅ できる |
| 読み取り、登録、変更、削除の API | ✅ できる |

段階ごとの内容と、完成の条件は[要件定義書](docs/requirements.md#11-開発の段階)にあります。

## はじめる

Docker Desktop、Java 25、Node.js 24 を用意し、Docker Desktop を起動しておきます。コマンドは、リポジトリの一番上のフォルダで実行します。

**1. データベースを起動する**

```bash
docker compose up -d --wait
```

**2. バックエンドを起動する**

```bash
cd backend && ./gradlew bootRun
```

**3. 画面を起動する** (別のターミナル)

```bash
npm --prefix frontend install
```

```bash
npm --prefix frontend run dev
```

**4. ブラウザで http://127.0.0.1:5173 を開く**

最初はボードがありません。画面で作成するか、[テストデータを入れてください](docs/development.md#テストデータを入れる)。

テストの実行や、ポートが使用中の場合の対処は[開発の手順](docs/development.md)にあります。

## 構成

```mermaid
flowchart LR
    B["ブラウザ"] --> F["フロントエンド<br>React + Vite<br>:5173"]
    F -->|"/api を中継"| A["バックエンド<br>Spring Boot<br>:8080"]
    A --> D[("PostgreSQL<br>:5432")]
```

| 部分 | 主な技術 |
|---|---|
| フロントエンド | React 19、TypeScript 6.0、Vite 8、React Router 8、TanStack Query 5、dnd-kit |
| バックエンド | Java 25、Spring Boot 4.2、Spring Data JPA、Flyway |
| データベース | PostgreSQL 18 (Docker Compose で起動) |
| テスト | JUnit、Testcontainers、Vitest、React Testing Library |

選んだ理由と詳しい版は[技術スタック](docs/tech-stack.md)にあります。

### フォルダ

| 場所 | 内容 |
|---|---|
| [`frontend/`](frontend/src) | 画面のコード |
| [`backend/`](backend/src) | API とデータベース操作のコード |
| [`docs/`](docs) | 要件や設計の文書 |
| [`mock/`](mock) | 画面の認識合わせ用の試作 |
| [`compose.yaml`](compose.yaml) | データベースを起動する設定 |

## API

| 呼び出し | 内容 |
|---|---|
| `GET /api/boards` | ボードの一覧 |
| `GET /api/boards/{boardId}` | ボードと、その中のリスト |
| `GET /api/lists/{listId}/cards` | リスト内のタスク |
| `GET /api/cards/{cardId}` | タスク 1 件 |
| `GET /api/labels` | ラベルの一覧 |
| `POST /api/boards` | ボードの作成 |
| `POST /api/boards/{boardId}/lists` | リストの追加 |
| `POST /api/lists/{listId}/cards` | タスクの追加 |
| `PUT /api/boards/{boardId}` | ボード名の変更 |
| `PUT /api/lists/{listId}` | リスト名の変更 |
| `PUT /api/cards/{cardId}` | タスクの内容の変更 |
| `PUT /api/lists/{listId}/position` | リストの並べ替え |
| `PUT /api/cards/{cardId}/position` | タスクの並べ替えと移動 |
| `DELETE /api/boards/{boardId}` | ボードの削除 |
| `DELETE /api/lists/{listId}` | リストの削除 |
| `DELETE /api/cards/{cardId}` | タスクの削除 |

送る内容、返る内容、エラーは [API の仕様](docs/api.md)にあります。

## ドキュメント

| 知りたいこと | 文書 |
|---|---|
| 何を作るか (全体) | [要件定義書](docs/requirements.md) |
| 利用者が何をするか | [ユースケース](docs/use-cases.md) |
| どんな画面があるか | [画面](docs/screens.md)、[画面の試作](mock/README.md) |
| 何ができるか | [機能要件](docs/functional-requirements.md) |
| どんな品質で動くか | [非機能要件](docs/non-functional-requirements.md) |
| どんなデータを持つか | [データと ER 図](docs/data.md) |
| どんな道具を使うか | [技術スタック](docs/tech-stack.md) |
| API の呼び方 | [API の仕様](docs/api.md) |
| 動かし方とテスト | [開発の手順](docs/development.md) |

## 開発の進め方

変更は、次の順で進めます。`main` への直接プッシュはできません。

[Issue](https://github.com/HidenoriMurai/TaskManagement/issues) を作る → ブランチを作る → [PR](https://github.com/HidenoriMurai/TaskManagement/pulls) を出す → マージする

ブランチ名などの詳しいルールは [CLAUDE.md](CLAUDE.md) にあります。開発には [Claude Code](https://claude.com/claude-code) を使っています。
