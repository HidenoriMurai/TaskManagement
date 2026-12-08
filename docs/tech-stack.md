# 技術スタック

[← 要件定義書に戻る](requirements.md)

関連: [データ](data.md) / [API](api.md) / [開発の手順](development.md) / [非機能要件](non-functional-requirements.md)

技術スタックは「アプリを作るのに使う言語や道具の組み合わせ」です。Java と Spring Boot、React、PostgreSQL を軸に、ほかの道具はこれに合わせて選んでいます。Next.js は使いません。

バージョンは、2026-12-08 時点でこのプロジェクトが実際に使っているものです。

## 全体の構成

| 部分 | 役割 | 主な技術 |
|---|---|---|
| フロントエンド | ブラウザに画面を表示し、操作を受け付ける | React 19、TypeScript 6.0 |
| バックエンド | データの確認と保存を行う | Java 25、Spring Boot 4.2 |
| データベース | データを保管する | PostgreSQL 18 |

フロントエンドとバックエンドは、API (画面とデータをやり取りする窓口) でつなぎます。API は REST (URL と操作の種類で処理を指定する方式) で作り、データは JSON (文字でデータを表す形式) でやり取りします。

## バックエンド

| 役割 | 使うもの | バージョン | 理由 |
|---|---|---|---|
| 言語 | Java (Temurin) | 25.0.5.1 (LTS) | 長期サポート版 (LTS) |
| フレームワーク (土台になる仕組み) | Spring Boot | 4.2.0 | 公式のひな形作成サービス (Spring Initializr) の現在の標準 |
| ビルド (組み立てと部品の管理) | Gradle | 9.9.3 | 設定は Groovy 形式の `build.gradle` で書く。解説が多い。Gradle Wrapper (プロジェクトに同梱する起動役) を使うので、Gradle のインストールは不要 |
| API の作成 | Spring Web MVC (Spring Framework) | 7.1.0 | Spring の基本の作り方 |
| データベースの操作 | Spring Data JPA | 4.2.0 | SQL (データベースへの命令文) を多く書かずに、保存と取得ができる |
| テーブルの変更管理 | Flyway | 12.11.0 | テーブルを作る SQL を履歴として残せる。6 色のラベルの登録もここで行う |
| 入力チェック | Bean Validation (Hibernate Validator) | 9.1.6 | 名前やタイトルの文字数と空白を確認する (N-04) |
| テスト | JUnit | 6.1.3 | Java の標準的なテストの道具 |
| テスト用のデータベース | Testcontainers | 2.0.5 | テスト用の本物の PostgreSQL を起動して確認できる |
| 整形のチェック | Spring Java Format | 0.0.48 | Spring 本体と同じ書き方にそろえる |
| コードチェック | Error Prone (Gradle の追加部品は 5.2.0) | 2.53.0 | コンパイルのときに、バグになりやすい書き方を指摘する |

上の道具は、すべて追加済みです。加えて Spring Boot Actuator を入れ、アプリとデータベースの状態を `/actuator/health` で確認できるようにしています。

次の部品は、上の道具と一緒に自動で入ります。

| 役割 | 使うもの | バージョン |
|---|---|---|
| データベースとオブジェクトの対応付け (JPA の実体) | Hibernate ORM | 7.4.15 |
| Web サーバー | Apache Tomcat | 11.0.27 |
| JSON の読み書き | Jackson | 3.1.8 |
| データベースへの接続 | PostgreSQL JDBC ドライバ | 42.7.14 |
| 接続の使い回し | HikariCP | 7.1.0 |

Lombok (定型コードを自動で作る道具) は使いません。Java の record (データをまとめる簡潔な書き方) で足ります。

## フロントエンド

| 役割 | 使うもの | バージョン | 理由 |
|---|---|---|---|
| 言語 | TypeScript | 6.0.3 | JavaScript に型 (データの種類の指定) を足した言語。間違いに早く気づける。7.0 は、コードチェックの道具 (typescript-eslint) がまだ対応していない |
| 画面の部品 | React、React DOM | 19.3.1 | 画面を部品に分けて作れる |
| 開発の道具 | Vite | 8.4.1 | 開発中の起動と、公開用ファイルの作成を行う |
| Vite の React 対応 | @vitejs/plugin-react | 6.3.1 | Vite で React を扱うための追加部品 |
| 画面の切り替え | React Router | 8.5.3 | ボード一覧 (S-1) とボード画面 (S-2) を URL で分ける |
| バックエンドとの通信 | TanStack Query、fetch (ブラウザの標準機能) | 5.108.6 | 読み込み中や保存に失敗したときの扱いを書きやすい (N-06) |
| ドラッグ＆ドロップ | @dnd-kit/core、@dnd-kit/sortable、@dnd-kit/utilities | 6.3.1、10.0.0、3.2.2 | リストとタスクの並べ替えと移動 (F-14、F-24、F-25)。新しい `@dnd-kit/react` は、まだ 0.x 版 (仕様が変わりやすい段階) のため使わない |
| 見た目 | CSS Modules (Vite の標準機能) | - | 部品ごとに CSS を分けられる。[モック](../mock/README.md)の見た目を流用しやすい |
| テスト | Vitest | 5.1.2 | Vite と組み合わせやすい |
| 画面のテスト | React Testing Library | 16.3.3 | 利用者の目線で画面を確認できる |
| テスト用の仮のブラウザ | jsdom | 31.0.1 | ブラウザを開かずに画面のテストができる |
| コードチェック | ESLint | 10.16.0 | 間違いやすい書き方を指摘する |
| TypeScript のコードチェック | typescript-eslint | 8.75.0 | ESLint で TypeScript を扱う |
| React のコードチェック | eslint-plugin-react-hooks | 7.1.1 | React の書き方の間違いを指摘する |
| 通信の書き方のチェック | @tanstack/eslint-plugin-query | 5.108.6 | TanStack Query の使い方の間違いを指摘する |
| 開発中の反映のチェック | eslint-plugin-react-refresh | 0.5.8 | 変更がすぐ画面に反映される仕組みを壊す書き方を指摘する |
| 整形 | Prettier | 3.10.2 | 書き方を自動でそろえる |

## データベースと開発環境

バックエンドの起動とテストには、Docker が必要です。起動の方法は[開発の手順](development.md)にあります。

| 役割 | 使うもの | バージョン | 理由 |
|---|---|---|---|
| データベース | PostgreSQL | 18.7 | 19 は出たばかりのため、情報の多い 18 を使う |
| データベースの起動 | Docker、Docker Compose | 29.8.1、5.5.1 | 設定ファイル 1 つで起動できる。データはボリューム (コンテナを作り直しても残る保存場所) に置く (N-01) |
| フロントエンドの実行環境 | Node.js | 24.15.0 | 長期サポート版 (LTS) |
| 部品の管理 | npm | 11.12.1 | Node.js に付属する |
| エディタ | VS Code と、Java・Spring Boot の拡張機能 | 1.144.1 | - |

## バージョンを指定している場所

版を上げたときは、この文書もあわせて直します。

| 対象 | ファイル |
|---|---|
| Java、Spring Boot | [`backend/build.gradle`](../backend/build.gradle)。Spring 関連の部品の版は、Spring Boot がまとめて決める |
| Gradle | [`backend/gradle/wrapper/gradle-wrapper.properties`](../backend/gradle/wrapper/gradle-wrapper.properties) |
| フロントエンドの部品 | [`frontend/package.json`](../frontend/package.json) (範囲の指定) と `frontend/package-lock.json` (実際の版) |
| PostgreSQL | [`compose.yaml`](../compose.yaml)。`postgres:18` の指定なので、18 の中の版は取得した時期で変わる |

## 方針

- 自分の PC の中だけで使うため、バックエンドとデータベースは `127.0.0.1` (自分の PC を指す住所) からの接続だけを受け付ける
- 開発中は、Vite の proxy (中継の機能) で `/api` への通信をバックエンドに渡す。これで CORS (別の場所との通信の制限) の設定が不要になる
