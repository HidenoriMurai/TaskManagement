---
name: dev-servers
description: 開発サーバー (バックエンドとフロントエンド) を起動、再起動、停止するときの手順。「サーバーを起動して」「動作確認したい」「画面を見たい」と頼まれたとき、または自分で表示や API を確認するときに使う。
---

# 開発サーバーの起動

バックエンドは **8080**、フロントエンドは **5173** で起動します。画面の中継先などがこの番号を前提にしているので、別のポートは使いません。

## 手順

1. データベースを起動する

   ```bash
   docker compose up -d --wait
   ```

2. 指定のポートを空ける。使っているプログラムがあれば止まる

   ```bash
   python3 -I .claude/hooks/port_guard.py backend frontend
   ```

3. アプリ内ブラウザの `preview_start` で、`backend`、`frontend` の順に起動する (設定は `.claude/launch.json`)

4. 起動を確認する。どちらも 200 なら成功

   ```bash
   curl -s --retry 30 --retry-delay 2 --retry-connrefused -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8080/actuator/health
   ```

   ```bash
   curl -s --retry 15 --retry-delay 1 --retry-connrefused -o /dev/null -w '%{http_code}\n' http://127.0.0.1:5173/api/boards
   ```

5. 利用者に http://127.0.0.1:5173 を案内する。手順 2 で止めたものがあれば、それも伝える

## 停止

`preview_stop` で止めます。アプリ内ブラウザ以外から起動されたサーバーは、手順 2 のコマンドで止まります。データベースは止めません。

## 守ること

- ポートが使用中でも、別の番号で起動しない。使っている側を止める。利用者の確認は不要で、止めたものを後で伝える
- `--port` や `server.port`、`SERVER_PORT` でポートを変えない
- 止めるのは 8080 と 5173 を待ち受けているものだけ。データベース (5432) などは止めない
- 空けられない場合は、起動せずに利用者へ伝える
