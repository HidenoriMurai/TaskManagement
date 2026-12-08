# API

[← 要件定義書に戻る](requirements.md)

関連: [データ](data.md) / [機能要件](functional-requirements.md) / [技術スタック](tech-stack.md)

API は、画面とデータをやり取りする窓口です。今あるのは、読み取りと登録 (新しく作る) です。開発中の接続先は `http://127.0.0.1:8080` です。

## 一覧

### 読み取り

| 呼び出し | 内容 | 見つからない場合 |
|---|---|---|
| `GET /api/boards` | ボードを作成順に返す。ボードがなければ `[]` | - |
| `GET /api/boards/{boardId}` | ボード 1 件と、その中のリストを左から順に返す | 404 |
| `GET /api/lists/{listId}/cards` | リスト内のタスクを、上から順に返す。タスクがなければ `[]` | リストがなければ 404 |
| `GET /api/cards/{cardId}` | タスク 1 件を返す | 404 |
| `GET /api/labels` | ラベル 6 色を id 順に返す | - |

### 登録

| 呼び出し | 内容 | 成功した場合 | 見つからない場合 |
|---|---|---|---|
| `POST /api/boards` | ボードを作る。一覧の最後に並ぶ | 201 と、作ったボード | - |
| `POST /api/boards/{boardId}/lists` | ボードの右端にリストを追加する | 201 と、作ったリスト | ボードがなければ 404 |
| `POST /api/lists/{listId}/cards` | リストの一番下にタスクを追加する | 201 と、作ったタスク | リストがなければ 404 |

番号の部分に数字以外を指定すると、400 を返します。

## 登録で送る形

JSON で送ります (`Content-Type: application/json`)。

ボードとリストは、名前 (`name`) だけです。

```json
{ "name": "個人開発" }
```

タスクは、次の形です。必須は `title` だけで、ほかは省略するか `null` にできます。

```json
{
  "title": "要件定義書を書く",
  "description": "目的、画面、機能、データをまとめる。",
  "dueDate": "2026-12-05",
  "priority": "high",
  "labelIds": [1, 4]
}
```

| 項目 | 内容 | 400 になる場合 |
|---|---|---|
| description | 説明文。空白だけなら「なし」として保存する | - |
| dueDate | 期限 (年-月-日) | 日付の形でない、存在しない日付 |
| priority | 優先度。`high`、`medium`、`low` | 3 つ以外の値 |
| labelIds | 付けるラベルの id の配列。同じ id は 1 回と数える | 存在しない id、`null` を含む |

名前 (`name`) とタイトル (`title`) には、次の決めごとがあります。

| 決めごと | 内容 |
|---|---|
| 文字数 | 1〜100 文字。範囲外や、項目がない場合は 400 |
| 空白 | 前後の空白 (全角を含む) を取り除いて保存する。空白だけの入力は 400 |
| 数え方 | 絵文字などの一部の文字は、2 文字と数える |

返る形は、下の読み取りと同じです。`GET /api/labels` は `[{ "id": 1, "color": "red" }]` の形の配列です。リストは `{ "id": 1, "name": "未着手" }` の形で返ります。

呼び出しの例です。

```bash
curl -X POST http://127.0.0.1:8080/api/boards -H 'Content-Type: application/json' -d '{"name": "読書"}'
```

## ボードの形

`GET /api/boards` は、次の形の配列です。

```json
[
  { "id": 1, "name": "個人開発" },
  { "id": 2, "name": "引っ越し" }
]
```

`GET /api/boards/{boardId}` は、リスト (`lists`) も返します。タスクは含まないので、リストごとに `GET /api/lists/{listId}/cards` で取得します。

```json
{
  "id": 1,
  "name": "個人開発",
  "lists": [
    { "id": 1, "name": "未着手" },
    { "id": 2, "name": "作業中" }
  ]
}
```

## タスクの形

一覧も 1 件の取得も、タスクは同じ形の JSON です。

```json
{
  "id": 3,
  "listId": 2,
  "title": "要件定義書を書く",
  "description": "目的、画面、機能、データをまとめる。",
  "dueDate": "2026-12-05",
  "priority": "high",
  "position": 0,
  "labels": [
    { "id": 1, "color": "red" },
    { "id": 4, "color": "green" }
  ]
}
```

| 項目 | 内容 |
|---|---|
| id | タスクID |
| listId | 所属リストの ID |
| title | タイトル |
| description | 説明文。なければ `null` |
| dueDate | 期限 (年-月-日)。なければ `null` |
| priority | 優先度。`high`、`medium`、`low` のどれか。なければ `null` |
| position | 並び順。小さいほど上 |
| labels | 付いているラベル (id 順)。なければ `[]` |
