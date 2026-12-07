// 画面の描画と操作。
// 流れは「データ (db) を変える → 画面を描き直す」の 1 つです。
// 入力された文字は textContent / value で扱い、HTML としては解釈させません。

const $ = (selector) => document.querySelector(selector);

let currentBoardId = null; // null なら S-1、番号があれば S-2
let openCardId = null; // S-3 で開いているカード
let addingList = false; // リスト追加の入力欄を開いているか
let addDraft = null; // S-5 で入力中の内容 { listId, label_ids, priority }
let drag = null; // ドラッグ中のもの { type: 'card' | 'list', id }
let nextId = 1000;

// ---------- 小さな道具 ----------

function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  Object.assign(node, props);
  node.append(...children);
  return node;
}

const byPosition = (a, b) => a.position - b.position;
const listsOf = (boardId) => db.lists.filter((list) => list.board_id === boardId).sort(byPosition);
const cardsOf = (listId) => db.cards.filter((card) => card.list_id === listId).sort(byPosition);
const findBoard = (id) => db.boards.find((board) => board.id === id);
const findList = (id) => db.lists.find((list) => list.id === id);
const findCard = (id) => db.cards.find((card) => card.id === id);

function renumber(items) {
  items.forEach((item, index) => { item.position = index; });
}

// N-04: 1〜100 文字。空白だけは空と同じ。問題があればメッセージを返す
function checkName(value) {
  const length = [...value.trim()].length;
  if (length === 0) return '入力してください。';
  if (length > 100) return `100 文字以内で入力してください (今は ${length} 文字)。`;
  return '';
}

// 日本語の変換を決める Enter は、確定の操作にしない
const isComposing = (event) => event.isComposing || event.keyCode === 229;

// ---------- 保存 (N-02、N-06) ----------

// すべての変更はここを通す。「保存エラーを試す」がオンの間は反映しない
function save(change) {
  if ($('#fail-toggle').checked) {
    showError('保存に失敗しました。変更は反映されていません。');
    return false;
  }
  change();
  hideErrors();
  return true;
}

function showError(message) {
  const banner = $('dialog[open] .error-banner') ?? $('#page-error');
  const close = el('button', { type: 'button', className: 'icon-button', textContent: '×', ariaLabel: '閉じる' });
  close.onclick = hideErrors;
  banner.replaceChildren(el('span', { textContent: message }), close);
  banner.hidden = false;
}

function hideErrors() {
  for (const banner of document.querySelectorAll('.error-banner')) banner.hidden = true;
}

// ---------- 削除確認 (S-4) ----------

function confirmDelete(title, notes) {
  const dialog = $('#confirm-dialog');
  $('#confirm-title').textContent = title;
  $('#confirm-body').replaceChildren(
    ...[...notes, 'この操作は元に戻せません。'].map((note) => el('p', { textContent: note })),
  );
  dialog.returnValue = '';
  dialog.showModal();
  return new Promise((resolve) => {
    dialog.addEventListener('close', () => resolve(dialog.returnValue === 'delete'), { once: true });
  });
}

// ---------- 名前の変更 (クリックすると入力欄になる) ----------

function editableName(getName, setName, label) {
  const button = el('button', { type: 'button', className: 'editable', textContent: getName(), title: `クリックして${label}を変更` });

  button.onclick = () => {
    const input = el('input', { type: 'text', className: 'input editable-input', value: getName(), ariaLabel: label });
    const message = el('p', { className: 'field-message', hidden: true });
    const wrapper = el('div', {}, input, message);
    const header = button.closest('.list-header');
    if (header) header.draggable = false; // 文字を選べるように、編集中はドラッグしない
    button.replaceWith(wrapper);
    input.select();

    let done = false;
    const finish = (notice = '') => {
      done = true;
      const next = editableName(getName, setName, label);
      if (header) header.draggable = true;
      if (notice) {
        const warning = el('p', { className: 'field-message', textContent: `変更していません。${notice}` });
        const box = el('div', {}, next, warning);
        wrapper.replaceWith(box);
        setTimeout(() => warning.remove(), 4000);
      } else {
        wrapper.replaceWith(next);
      }
    };

    const commit = (leaving) => {
      if (done) return;
      const error = checkName(input.value);
      if (error && !leaving) {
        message.textContent = error;
        message.hidden = false;
        return;
      }
      if (!error && input.value.trim() !== getName()) {
        save(() => setName(input.value.trim()));
      }
      finish(error);
    };

    input.onkeydown = (event) => {
      if (isComposing(event)) return;
      if (event.key === 'Enter') commit(false);
      if (event.key === 'Escape') finish();
    };
    input.onblur = () => commit(true);
  };

  return button;
}

// ---------- リストの追加 (その場が入力欄になる) ----------

function listAdder(boardId, position) {
  if (!addingList) {
    const button = el('button', { type: 'button', className: 'add-button', textContent: '+ リストを追加' });
    button.onclick = () => { addingList = true; render(); };
    return button;
  }

  const input = el('input', { type: 'text', className: 'input add-input', placeholder: 'リスト名を入力', ariaLabel: 'リスト名を入力' });
  const message = el('p', { className: 'field-message', hidden: true });
  const cancel = el('button', { type: 'button', className: 'icon-button', textContent: '×', ariaLabel: 'やめる' });
  const form = el('form', { className: 'add-form', noValidate: true },
    input,
    message,
    el('div', { className: 'add-form-actions' },
      el('button', { type: 'submit', className: 'button button-primary', textContent: '追加' }),
      cancel,
    ),
  );

  const close = () => { addingList = false; render(); };
  cancel.onclick = close;
  input.onkeydown = (event) => {
    if (event.key === 'Enter' && isComposing(event)) event.preventDefault();
    if (event.key === 'Escape' && !isComposing(event)) close();
  };
  form.onsubmit = (event) => {
    event.preventDefault();
    const error = checkName(input.value);
    if (error) {
      message.textContent = error;
      message.hidden = false;
      input.focus();
      return;
    }
    // 成功したら描き直す (入力欄は開いたままで、続けて追加できる)
    if (save(() => db.lists.push({ id: nextId++, board_id: boardId, name: input.value.trim(), position }))) render();
  };

  return form;
}

// ---------- 画面の描画 ----------

function render() {
  const board = findBoard(currentBoardId);
  $('#app-title').hidden = Boolean(board);
  $('#board-header').hidden = !board;
  $('#board-list-page').hidden = Boolean(board);
  $('#board-page').hidden = !board;

  if (board) renderBoard(board);
  else renderBoardList();

  const input = $('.add-input');
  if (input) input.focus();
}

// S-1
function renderBoardList() {
  $('#board-empty').hidden = db.boards.length > 0;
  $('#board-tiles').replaceChildren(...db.boards.map((board) => {
    const open = el('button', { type: 'button', className: 'board-open', textContent: board.name });
    open.onclick = () => { currentBoardId = board.id; addingList = false; hideErrors(); render(); };
    const remove = el('button', { type: 'button', className: 'button', textContent: '削除' });
    remove.onclick = () => deleteBoard(board.id);
    return el('li', { className: 'board-tile' }, open, remove);
  }));
}

// S-2
function renderBoard(board) {
  $('#board-name').replaceChildren(
    editableName(() => board.name, (name) => { board.name = name; }, 'ボード名'),
  );

  const lists = listsOf(board.id);
  const adderColumn = el('div', { className: 'list-adder' }, listAdder(board.id, lists.length));
  if (lists.length === 0) {
    adderColumn.append(el('p', { className: 'empty', textContent: 'リストがありません。「未着手」などのリストを追加しましょう。' }));
  }

  $('#board-page').replaceChildren(...lists.map(renderList), adderColumn);
}

function renderList(list) {
  const remove = el('button', { type: 'button', className: 'icon-button', textContent: '×', ariaLabel: 'リストを削除' });
  remove.onclick = () => deleteList(list.id);

  const header = el('div', { className: 'list-header', draggable: true },
    el('div', {}, editableName(() => list.name, (name) => { list.name = name; }, 'リスト名')),
    remove,
  );
  const cards = el('div', { className: 'cards' }, ...cardsOf(list.id).map(renderCard));
  const addTask = el('button', { type: 'button', className: 'add-button', textContent: '+ タスクを追加' });
  addTask.onclick = () => openAddDialog(list.id);
  const section = el('section', { className: 'list' },
    header,
    cards,
    addTask,
  );
  section.dataset.id = list.id;

  header.ondragstart = (event) => startDrag(event, 'list', list.id, section);
  header.ondragend = endDrag;
  section.ondragover = (event) => {
    if (drag?.type !== 'card') return;
    event.preventDefault();
    placeCardPlaceholder(cards, event.clientY);
  };
  section.ondrop = (event) => {
    if (drag?.type !== 'card') return;
    event.preventDefault();
    dropCard(list.id, cards);
  };

  return section;
}

// F-34: ボード画面のタスクに、ラベル、優先度、期限を表示する
function renderCard(card) {
  const node = el('div', { className: 'card', draggable: true, tabIndex: 0, role: 'button' });
  node.dataset.id = card.id; // ドラッグ中の位置の計算に使う

  if (card.label_ids.length > 0) {
    const labels = LABELS.filter((label) => card.label_ids.includes(label.id));
    node.append(el('div', { className: 'card-labels' },
      ...labels.map((label) => el('span', { className: `card-label label-${label.color}`, title: label.name })),
    ));
  }
  node.append(el('div', { textContent: card.title }));
  const meta = el('div', { className: 'card-meta' });
  const priority = PRIORITIES.find((item) => item.value === card.priority);
  if (priority) {
    // F-35: 色と文字の両方で見分けられるようにする
    meta.append(el('span', { className: `priority-badge priority-${priority.value}`, textContent: `優先度 ${priority.name}` }));
  }
  if (card.due_date) {
    // F-32: 期限日の翌日から赤色
    const overdue = card.due_date < dateFromToday(0);
    const [, month, day] = card.due_date.split('-');
    meta.append(el('span', { className: overdue ? 'card-due overdue' : 'card-due', textContent: `期限 ${month}/${day}` }));
  }
  if (meta.children.length > 0) node.append(meta);

  node.onclick = () => openCard(card.id);
  node.onkeydown = (event) => { if (event.key === 'Enter') { event.preventDefault(); openCard(card.id); } };
  node.ondragstart = (event) => startDrag(event, 'card', card.id, node);
  node.ondragend = endDrag;
  return node;
}

// ---------- 削除 ----------

async function deleteBoard(boardId) {
  const board = findBoard(boardId);
  const listIds = listsOf(boardId).map((list) => list.id);
  const cardCount = db.cards.filter((card) => listIds.includes(card.list_id)).length;
  const notes = listIds.length > 0 ? [`中のリスト ${listIds.length} 個、タスク ${cardCount} 件も削除されます。`] : [];
  if (!await confirmDelete(`「${board.name}」ボードを削除しますか？`, notes)) return;

  save(() => {
    db.cards = db.cards.filter((card) => !listIds.includes(card.list_id));
    db.lists = db.lists.filter((list) => list.board_id !== boardId);
    db.boards = db.boards.filter((item) => item.id !== boardId);
  });
  render();
}

async function deleteList(listId) {
  const list = findList(listId);
  const count = cardsOf(listId).length;
  const notes = count > 0 ? [`中のタスク ${count} 件も削除されます。`] : [];
  if (!await confirmDelete(`「${list.name}」リストを削除しますか？`, notes)) return;

  save(() => {
    db.cards = db.cards.filter((card) => card.list_id !== listId);
    db.lists = db.lists.filter((item) => item.id !== listId);
    renumber(listsOf(list.board_id));
  });
  render();
}

async function deleteCard(cardId) {
  const card = findCard(cardId);
  if (!await confirmDelete(`「${card.title}」タスクを削除しますか？`, [])) return;

  const deleted = save(() => {
    db.cards = db.cards.filter((item) => item.id !== cardId);
    renumber(cardsOf(card.list_id));
  });
  if (deleted) {
    $('#card-dialog').close();
    openCardId = null;
    render();
  }
}

// ---------- ラベルと優先度の選択 (S-3、S-5 で共通) ----------

function labelButtons(onSelect) {
  return LABELS.map((label) => {
    const button = el('button', { type: 'button', className: `label-option label-${label.color}`, value: label.id, textContent: label.name });
    button.onclick = () => onSelect(label.id);
    return button;
  });
}

function priorityButtons(onSelect) {
  return [{ value: '', name: 'なし' }, ...PRIORITIES].map((priority) => {
    const button = el('button', { type: 'button', className: `priority-option priority-${priority.value || 'none'}`, value: priority.value, textContent: priority.name });
    button.onclick = () => onSelect(priority.value || null);
    return button;
  });
}

// ボタンは作り直さず、選ばれている状態だけ変える
function showSelected(labelPicker, priorityPicker, { label_ids, priority }) {
  for (const button of labelPicker.children) {
    button.ariaPressed = String(label_ids.includes(Number(button.value)));
  }
  for (const button of priorityPicker.children) {
    button.ariaPressed = String(button.value === (priority ?? ''));
  }
}

const toggled = (ids, id) => (ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id]);

// ---------- タスク追加 (S-5) ----------

// 「追加」を押すまで、入力した内容はデータに入れない
function openAddDialog(listId) {
  addDraft = { listId, label_ids: [], priority: null };
  hideErrors();
  $('#add-form').reset();
  $('#add-title-message').hidden = true;
  $('#add-heading').textContent = `「${findList(listId).name}」にタスクを追加`;
  showSelected($('#add-labels'), $('#add-priority'), addDraft);
  $('#add-dialog').showModal();
  $('#add-title').focus();
}

function setUpAddDialog() {
  const dialog = $('#add-dialog');
  const title = $('#add-title');
  const message = $('#add-title-message');
  const refresh = () => showSelected($('#add-labels'), $('#add-priority'), addDraft);

  $('#add-labels').append(...labelButtons((id) => { addDraft.label_ids = toggled(addDraft.label_ids, id); refresh(); }));
  $('#add-priority').append(...priorityButtons((priority) => { addDraft.priority = priority; refresh(); }));
  $('#add-due-clear').onclick = () => { $('#add-due').value = ''; };
  $('#add-close').onclick = () => dialog.close();
  $('#add-cancel').onclick = () => dialog.close();
  title.oninput = () => { message.hidden = true; };
  title.onkeydown = (event) => {
    if (event.key === 'Enter' && isComposing(event)) event.preventDefault();
  };

  $('#add-form').onsubmit = (event) => {
    event.preventDefault();
    const error = checkName(title.value);
    if (error) {
      message.textContent = error;
      message.hidden = false;
      title.focus();
      return;
    }
    const { listId, label_ids, priority } = addDraft;
    // 保存に失敗した場合は、入力した内容を残したまま小窓を開いておく
    const added = save(() => db.cards.push({
      id: nextId++,
      list_id: listId,
      title: title.value.trim(),
      description: $('#add-description').value,
      due_date: $('#add-due').value || null,
      priority,
      position: cardsOf(listId).length,
      label_ids,
    }));
    if (added) {
      dialog.close();
      render();
    }
  };
}

// ---------- タスク詳細 (S-3) ----------

function openCard(cardId) {
  openCardId = cardId;
  hideErrors();
  $('#card-title-message').hidden = true;
  fillCardDialog();
  $('#card-dialog').showModal();
}

// ラベルと優先度のボタンは作り直さない (入力中の確定と、ボタンを押す操作がぶつからないように)
function fillCardDialog() {
  const card = findCard(openCardId);
  $('#card-title').value = card.title;
  $('#card-description').value = card.description;
  if ($('#card-due').value !== (card.due_date ?? '')) $('#card-due').value = card.due_date ?? '';
  showSelected($('#card-labels'), $('#card-priority'), card);
}

// S-3 での変更。保存して、小窓と後ろのボード画面の両方を更新する
function updateCard(change) {
  const card = findCard(openCardId);
  if (!card) return;
  save(() => change(card));
  fillCardDialog();
  render();
}

function closeCard() {
  document.activeElement?.blur(); // 入力中の内容を確定してから閉じる
  $('#card-dialog').close();
}

function setUpCardDialog() {
  const dialog = $('#card-dialog');
  const title = $('#card-title');
  const message = $('#card-title-message');

  $('#card-labels').append(...labelButtons((id) => updateCard((card) => { card.label_ids = toggled(card.label_ids, id); })));
  $('#card-priority').append(...priorityButtons((priority) => updateCard((card) => { card.priority = priority; })));

  title.onchange = () => {
    const error = checkName(title.value);
    message.textContent = error ? `変更していません。${error}` : '';
    message.hidden = !error;
    if (error) fillCardDialog();
    else updateCard((card) => { card.title = title.value.trim(); });
  };
  title.onkeydown = (event) => {
    if (event.key === 'Enter' && !isComposing(event)) title.blur();
  };

  $('#card-description').onchange = (event) => {
    const description = event.target.value;
    updateCard((card) => { card.description = description; });
  };
  $('#card-due').onchange = (event) => {
    const due = event.target.value || null;
    updateCard((card) => { card.due_date = due; });
  };
  $('#card-due-clear').onclick = () => updateCard((card) => { card.due_date = null; });
  $('#card-delete').onclick = () => deleteCard(openCardId);
  $('#card-close').onclick = closeCard;

  // Esc キーで閉じるときも、入力中の内容を確定する
  dialog.addEventListener('cancel', () => document.activeElement?.blur());
  dialog.addEventListener('close', () => {
    // close の通知は少し遅れて届くので、すぐ別のカードを開いていた場合は何もしない
    if (!dialog.open) openCardId = null;
  });
}

// ---------- ドラッグ＆ドロップ (F-14、F-24、F-25) ----------

function startDrag(event, type, id, node) {
  drag = { type, id };
  event.dataTransfer.effectAllowed = 'move';
  event.dataTransfer.setData('application/x-mock', String(id));
  if (type === 'list') event.dataTransfer.setDragImage(node, 20, 20);
  setTimeout(() => node.classList.add('dragging'));
}

// ドロップせずにやめた場合も、目印を消して元の表示に戻す
function endDrag() {
  if (!drag) return;
  drag = null;
  render();
}

// ポインタの位置から、何番目に入るかを決めて目印を置く
function placePlaceholder(container, selector, className, isBefore, end = null) {
  let placeholder = $('.placeholder');
  if (!placeholder) placeholder = el('div', { className: `placeholder ${className}` });
  const items = [...container.querySelectorAll(selector)].filter((item) => Number(item.dataset.id) !== drag.id);
  const next = items.find(isBefore) ?? end;
  container.insertBefore(placeholder, next);
}

function placeCardPlaceholder(container, y) {
  placePlaceholder(container, '.card', 'card-placeholder', (item) => {
    const box = item.getBoundingClientRect();
    return y < box.top + box.height / 2;
  });
}

// 目印より前にある、ドラッグ中のもの以外の数が、入る位置になる
function placeholderIndex(container, selector) {
  let index = 0;
  for (const child of container.children) {
    if (child.classList.contains('placeholder')) break;
    if (child.matches(selector) && Number(child.dataset.id) !== drag.id) index += 1;
  }
  return index;
}

function dropCard(listId, container) {
  if (!$('.placeholder')) return;
  const card = findCard(drag.id);
  const index = placeholderIndex(container, '.card');
  drag = null;

  save(() => {
    const sourceListId = card.list_id;
    const target = cardsOf(listId).filter((item) => item.id !== card.id);
    target.splice(index, 0, card);
    card.list_id = listId;
    renumber(target);
    if (sourceListId !== listId) renumber(cardsOf(sourceListId));
  });
  render();
}

function setUpListDrop() {
  const page = $('#board-page');
  page.ondragover = (event) => {
    if (drag?.type !== 'list') return;
    event.preventDefault();
    placePlaceholder(page, '.list', 'list-placeholder', (item) => {
      const box = item.getBoundingClientRect();
      return event.clientX < box.left + box.width / 2;
    }, page.querySelector('.list-adder'));
  };
  page.ondrop = (event) => {
    if (drag?.type !== 'list' || !$('.placeholder')) return;
    event.preventDefault();
    const list = findList(drag.id);
    const index = placeholderIndex(page, '.list');
    drag = null;

    save(() => {
      const lists = listsOf(list.board_id).filter((item) => item.id !== list.id);
      lists.splice(index, 0, list);
      renumber(lists);
    });
    render();
  };
}

// ---------- 最初の準備 ----------

function setUpBoardForm() {
  const input = $('#board-input');
  const message = $('#board-form-message');

  input.onkeydown = (event) => {
    if (event.key === 'Enter' && isComposing(event)) event.preventDefault();
  };
  input.oninput = () => { message.hidden = true; };
  $('#board-form').onsubmit = (event) => {
    event.preventDefault();
    const error = checkName(input.value);
    message.textContent = error;
    message.hidden = !error;
    if (error) return;
    if (save(() => db.boards.push({ id: nextId++, name: input.value.trim() }))) {
      input.value = '';
      render();
    }
  };
}

$('#back-button').onclick = () => { currentBoardId = null; addingList = false; hideErrors(); render(); };
setUpBoardForm();
setUpCardDialog();
setUpAddDialog();
setUpListDrop();
render();
