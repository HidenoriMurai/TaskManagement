# データ

[← 要件定義書に戻る](requirements.md)

関連: [機能要件](functional-requirements.md) / [非機能要件](non-functional-requirements.md) / [技術スタック](tech-stack.md)

## ER 図

テーブルと、テーブル同士の関係を表す図です。

![ER 図](er-diagram.svg)

| 記号 | 意味 |
|---|---|
| 線の端の縦線 2 本 | 1 |
| 線の端の丸と、3 本に分かれた線 | 0 以上の多数 |
| PK | 主キー |
| FK | 外部キー |

- 1 つのボードは、0 個以上のリストを持つ
- 1 つのリストは、0 件以上のタスクを持つ
- タスクとラベルは多対多なので、中間テーブルの card_labels でつなぐ

## データ構造

データベースのテーブル (データを入れる表) の定義です。型は PostgreSQL の型で書いています。

| 型 | 意味 |
|---|---|
| bigint | 大きな範囲を扱える整数 |
| integer | 整数 |
| varchar(n) | n 文字までの文字列 |
| text | 長さを決めない文字列 |
| timestamptz | 日時 (タイムゾーンを考慮する) |
| date | 日付 |

- PK (主キー): 1 件ずつを区別するための項目
- FK (外部キー): 別のテーブルのデータを指す項目

### テーブル一覧

| テーブル名 | 内容 |
|---|---|
| boards | ボード |
| lists | リスト |
| cards | タスク |
| labels | ラベル |
| card_labels | どのタスクにどのラベルが付いているか (中間テーブル) |

### boards

| 項目名 | 意味 | 型 | 必須 | キー | 備考 |
|---|---|---|---|---|---|
| id | ボードID | bigint | ○ | PK | 自動で番号を振る |
| name | ボード名 | varchar(100) | ○ | | |
| created_at | 作成日時 | timestamptz | ○ | | ボード一覧は作成順に表示する |

### lists

| 項目名 | 意味 | 型 | 必須 | キー | 備考 |
|---|---|---|---|---|---|
| id | リストID | bigint | ○ | PK | 自動で番号を振る |
| board_id | 所属ボード | bigint | ○ | FK (boards.id) | |
| name | リスト名 | varchar(100) | ○ | | |
| position | 並び順 | integer | ○ | | 小さい順に左から並べる |

### cards

| 項目名 | 意味 | 型 | 必須 | キー | 備考 |
|---|---|---|---|---|---|
| id | タスクID | bigint | ○ | PK | 自動で番号を振る |
| list_id | 所属リスト | bigint | ○ | FK (lists.id) | |
| title | タイトル | varchar(100) | ○ | | |
| description | 説明文 | text | | | |
| due_date | 期限 | date | | | |
| priority | 優先度 | varchar(10) | | | high (高)、medium (中)、low (低) だけを許可する (CHECK 制約)。空は「なし」 |
| position | 並び順 | integer | ○ | | 小さい順に上から並べる |

### labels

| 項目名 | 意味 | 型 | 必須 | キー | 備考 |
|---|---|---|---|---|---|
| id | ラベルID | bigint | ○ | PK | 自動で番号を振る |
| color | 色 | varchar(20) | ○ | | 重複不可。6 色をあらかじめ登録する |

### card_labels

| 項目名 | 意味 | 型 | 必須 | キー | 備考 |
|---|---|---|---|---|---|
| card_id | タスクID | bigint | ○ | PK、FK (cards.id) | 2 項目の組み合わせで主キー |
| label_id | ラベルID | bigint | ○ | PK、FK (labels.id) | |

### 削除したときの扱い

| 削除するもの | 一緒に削除するもの |
|---|---|
| ボード | 中のリスト、タスク、ラベルの割り当て |
| リスト | 中のタスク、ラベルの割り当て |
| タスク | ラベルの割り当て |

外部キーに ON DELETE CASCADE (親を削除すると、子も一緒に削除する設定) を指定して実現します。

ラベル (6 色) そのものは削除しません。
