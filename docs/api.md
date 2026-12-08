# API

[← 要件定義書に戻る](requirements.md)

関連: [データ](data.md) / [機能要件](functional-requirements.md) / [技術スタック](tech-stack.md)

API は、画面とデータをやり取りする窓口です。今あるのは、読み取りだけです。開発中の接続先は `http://127.0.0.1:8080` です。

## 一覧

| 呼び出し | 内容 | 見つからない場合 |
|---|---|---|
| `GET /api/boards` | ボードを作成順に返す。ボードがなければ `[]` | - |
| `GET /api/boards/{boardId}` | ボード 1 件と、その中のリストを左から順に返す | 404 |
| `GET /api/lists/{listId}/cards` | リスト内のタスクを、上から順に返す。タスクがなければ `[]` | リストがなければ 404 |
| `GET /api/cards/{cardId}` | タスク 1 件を返す | 404 |

番号の部分に数字以外を指定すると、400 を返します。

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
