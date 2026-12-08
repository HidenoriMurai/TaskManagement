# 技術スタック

[← 要件定義書に戻る](requirements.md)

関連: [データ](data.md) / [機能要件](functional-requirements.md) / [非機能要件](non-functional-requirements.md)

技術スタックは「アプリを作るのに使う言語や道具の組み合わせ」です。Java と Spring Boot、React、PostgreSQL を軸に、ほかの道具はこれに合わせて選んでいます。Next.js は使いません。

バージョンは 2026-12-08 時点で確認したものです。

## 全体の構成

| 部分 | 役割 | 主な技術 |
|---|---|---|
| フロントエンド | ブラウザに画面を表示し、操作を受け付ける | React、TypeScript |
| バックエンド | データの確認と保存を行う | Java、Spring Boot |
| データベース | データを保管する | PostgreSQL |

フロントエンドとバックエンドは、API (画面とデータをやり取りする窓口) でつなぎます。API は REST (URL と操作の種類で処理を指定する方式) で作り、データは JSON (文字でデータを表す形式) でやり取りします。

## バックエンド

| 役割 | 使うもの | 理由 |
|---|---|---|
| 言語 | Java 25 | 長期サポート版 (LTS) |
| フレームワーク (土台になる仕組み) | Spring Boot 4.2 | 公式のひな形作成サービス (Spring Initializr) の現在の標準 |
| ビルド (組み立てと部品の管理) | Gradle | 設定は Groovy 形式の `build.gradle` で書く。解説が多い。Gradle Wrapper (プロジェクトに同梱する起動役) を使うので、Gradle のインストールは不要 |
| API の作成 | Spring Web MVC | Spring の基本の作り方 |
| データベースの操作 | Spring Data JPA | SQL (データベースへの命令文) を多く書かずに、保存と取得ができる |
| テーブルの変更管理 | Flyway | テーブルを作る SQL を履歴として残せる。6 色のラベルの登録もここで行う |
| 入力チェック | Bean Validation | 名前やタイトルの文字数と空白を確認する (N-04) |
| テスト | JUnit、Testcontainers | テスト用の本物の PostgreSQL を起動して確認できる |

最初のひな形には、Spring Web MVC、Bean Validation、JUnit だけを入れています。Spring Data JPA、Flyway、Testcontainers は、データベースを使い始める時に追加します。接続先のデータベースがないと、起動に失敗するためです。

Lombok (定型コードを自動で作る道具) は使いません。Java の record (データをまとめる簡潔な書き方) で足ります。

## フロントエンド

| 役割 | 使うもの | 理由 |
|---|---|---|
| 言語 | TypeScript 6.0 | JavaScript に型 (データの種類の指定) を足した言語。間違いに早く気づける。7.0 は、コードチェックの道具 (typescript-eslint) がまだ対応していない |
| 画面の部品 | React 19 | 画面を部品に分けて作れる |
| 開発の道具 | Vite 8 | 開発中の起動と、公開用ファイルの作成を行う |
| 実行環境と部品の管理 | Node.js 24、npm | PC に導入済み |
| 画面の切り替え | React Router | ボード一覧 (S-1) とボード画面 (S-2) を URL で分ける |
| バックエンドとの通信 | TanStack Query、fetch | 読み込み中や保存に失敗したときの扱いを書きやすい (N-06) |
| ドラッグ＆ドロップ | dnd-kit (`@dnd-kit/core`、`@dnd-kit/sortable`) | リストとタスクの並べ替えと移動 (F-14、F-24、F-25) |
| 見た目 | CSS Modules | 部品ごとに CSS を分けられる。[モック](../mock/README.md)の見た目を流用しやすい |
| テスト | Vitest、React Testing Library | Vite と組み合わせやすい |
| コードチェックと整形 | ESLint、Prettier | 間違いやすい書き方の指摘と、書き方の統一 |

dnd-kit には新しい `@dnd-kit/react` もありますが、まだ 0.x 版 (仕様が変わりやすい段階) のため使いません。ドラッグ＆ドロップを作る段階 2 の開始時に、もう一度確認します。

## データベースと開発環境

PostgreSQL と Docker Compose は、データベースを使い始める段階から使います。それまでは、Docker を起動しなくてもバックエンドが動きます。

| 役割 | 使うもの | 理由 |
|---|---|---|
| データベース | PostgreSQL 18 | 19 は出たばかりのため、情報の多い 18 を使う |
| データベースの起動 | Docker Compose | 設定ファイル 1 つで起動できる。データはボリューム (コンテナを作り直しても残る保存場所) に置く (N-01) |
| エディタ | VS Code と、Java・Spring Boot の拡張機能 | VS Code は PC に導入済み |

## 方針

- 自分の PC の中だけで使うため、バックエンドとデータベースは `127.0.0.1` (自分の PC を指す住所) からの接続だけを受け付ける
- 開発中は、Vite の proxy (中継の機能) で `/api` への通信をバックエンドに渡す。これで CORS (別の場所との通信の制限) の設定が不要になる

## フォルダ構成の予定

| 場所 | 内容 |
|---|---|
| `backend/` | バックエンドのコード |
| `frontend/` | フロントエンドのコード |
| `compose.yaml` | データベースを起動する設定 (データベースを使い始める時に作る) |

## 準備の状況

| 道具 | 状況 (2026-12-08) |
|---|---|
| Node.js 24 | 導入済み |
| Docker | 導入済み (データベースを使い始める時から使う) |
| Java 25 | 導入済み (Temurin) |
