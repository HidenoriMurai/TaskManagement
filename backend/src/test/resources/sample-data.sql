-- 動作確認と自動テストで使うテストデータです。内容は mock/data.js に合わせています。
--
-- 注意: 実行すると、ボード、リスト、タスクをすべて削除してから入れ直します。
-- 番号 (id) も 1 から振り直すので、何度実行しても同じ番号になります。ラベル 6 色は残ります。

TRUNCATE TABLE boards RESTART IDENTITY CASCADE;

-- id は上から 1, 2, 3
INSERT INTO boards (name)
VALUES ('個人開発'),
       ('引っ越し'),
       ('資格の勉強');

-- id は上から 1 〜 5
INSERT INTO lists (board_id, name, position)
VALUES (1, '未着手', 0),
       (1, '作業中', 1),
       (1, '完了', 2),
       (2, 'やること', 0),
       (2, '完了', 1);

-- id は上から 1 〜 6。リスト 5 は、タスクがない場合の確認用に空のままにする
INSERT INTO cards (list_id, title, description, due_date, priority, position)
VALUES (1, '画面設計をする', NULL, '2026-12-11', 'medium', 0),
       (1, '技術を選ぶ', NULL, NULL, 'low', 1),
       (2, '要件定義書を書く', '目的、画面、機能、データをまとめる。', '2026-12-05', 'high', 0),
       (3, 'リポジトリを作る', NULL, NULL, NULL, 0),
       (4, '引っ越し業者に見積もりを頼む', NULL, '2026-12-08', 'high', 0),
       (4, '住所変更の手続きを調べる', NULL, '2026-12-22', NULL, 1);

INSERT INTO card_labels (card_id, label_id)
SELECT assigned.card_id, labels.id
FROM (VALUES (1, 'blue'),
             (3, 'red'),
             (3, 'green'),
             (4, 'green'),
             (5, 'orange')) AS assigned (card_id, color)
         JOIN labels ON labels.color = assigned.color;
