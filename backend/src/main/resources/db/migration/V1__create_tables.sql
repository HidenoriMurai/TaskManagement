-- テーブルの定義は docs/data.md に対応しています。
-- 一度適用したこのファイルは書き換えず、変更は V3 以降の新しいファイルに書きます。

CREATE TABLE boards (
    id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name       varchar(100) NOT NULL,
    created_at timestamptz  NOT NULL DEFAULT now()
);

CREATE TABLE lists (
    id       bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    board_id bigint       NOT NULL REFERENCES boards (id) ON DELETE CASCADE,
    name     varchar(100) NOT NULL,
    position integer      NOT NULL
);

CREATE TABLE cards (
    id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    list_id     bigint       NOT NULL REFERENCES lists (id) ON DELETE CASCADE,
    title       varchar(100) NOT NULL,
    description text,
    due_date    date,
    priority    varchar(10) CHECK (priority IN ('high', 'medium', 'low')),
    position    integer      NOT NULL
);

CREATE TABLE labels (
    id    bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    color varchar(20) NOT NULL UNIQUE
);

CREATE TABLE card_labels (
    card_id  bigint NOT NULL REFERENCES cards (id) ON DELETE CASCADE,
    label_id bigint NOT NULL REFERENCES labels (id),
    PRIMARY KEY (card_id, label_id)
);

-- 外部キーの列の索引。card_labels.card_id は主キーの先頭なので不要です。
CREATE INDEX idx_lists_board_id ON lists (board_id);
CREATE INDEX idx_cards_list_id ON cards (list_id);
CREATE INDEX idx_card_labels_label_id ON card_labels (label_id);
