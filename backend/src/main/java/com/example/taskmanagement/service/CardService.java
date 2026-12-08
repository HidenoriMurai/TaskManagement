package com.example.taskmanagement.service;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Set;

import com.example.taskmanagement.dto.CardRequest;
import com.example.taskmanagement.dto.CardResponse;
import com.example.taskmanagement.entity.Card;
import com.example.taskmanagement.entity.Label;
import com.example.taskmanagement.entity.Priority;
import com.example.taskmanagement.entity.TaskList;
import com.example.taskmanagement.repository.CardRepository;
import com.example.taskmanagement.repository.LabelRepository;
import com.example.taskmanagement.repository.TaskListRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * タスクの読み取り、登録、変更、移動、削除。ラベルなどは使う時に DB から読むので、
 * 返す形への変換まで、このクラスのトランザクション (一連の DB 操作) の中で行う。
 */
@Service
@Transactional(readOnly = true)
public class CardService {

	private final CardRepository cards;

	private final TaskListRepository lists;

	private final LabelRepository labels;

	public CardService(CardRepository cards, TaskListRepository lists, LabelRepository labels) {
		this.cards = cards;
		this.lists = lists;
		this.labels = labels;
	}

	public List<CardResponse> findByList(Long listId) {
		// 「タスクがないリスト」と「存在しないリスト」を区別する
		if (!lists.existsById(listId)) {
			throw new ResponseStatusException(HttpStatus.NOT_FOUND, "リストがありません");
		}
		return cards.findByListIdOrderByPositionAsc(listId).stream()
			.map(CardResponse::from)
			.toList();
	}

	public CardResponse findById(Long cardId) {
		return CardResponse.from(getCard(cardId));
	}

	/** リストの一番下にタスクを追加する。 */
	@Transactional
	public CardResponse create(Long listId, CardRequest request) {
		TaskList list = lists.findById(listId)
			.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "リストがありません"));
		int position = cards.findFirstByListIdOrderByPositionDesc(listId)
			.map(last -> last.getPosition() + 1)
			.orElse(0);
		Card card = new Card(list, request.title(), position);
		apply(card, request);
		return CardResponse.from(cards.save(card));
	}

	/** タスクの内容を置き換える。所属リストと並び順は変えない。 */
	@Transactional
	public CardResponse update(Long cardId, CardRequest request) {
		Card card = getCard(cardId);
		apply(card, request);
		return CardResponse.from(card);
	}

	/** ラベルの割り当ても消える。残るタスクの番号は詰めない (次の移動で振り直す)。 */
	@Transactional
	public void delete(Long cardId) {
		cards.delete(getCard(cardId));
	}

	/**
	 * タスクを、指定したリストの position 番目へ移す。末尾より大きい position は、末尾にする。
	 * 移動先と移動元の番号は、0 から振り直す。
	 */
	@Transactional
	public CardResponse move(Long cardId, Long listId, int position) {
		Card card = getCard(cardId);
		TaskList source = card.getList();
		// 送られた内容の誤りなので、400 にする。別のボードへは移せない
		TaskList target = lists.findById(listId)
			.filter(list -> list.getBoard().getId().equals(source.getBoard().getId()))
			.orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "移動先のリストがありません"));

		List<Card> targetCards = cardsExcept(target, card);
		targetCards.add(Math.min(position, targetCards.size()), card);
		if (!source.getId().equals(target.getId())) {
			renumber(cardsExcept(source, card));
			card.setList(target);
		}
		renumber(targetCards);
		return CardResponse.from(card);
	}

	/** リスト内のタスクを上から順に並べたもの。指定したタスクは除く。 */
	private List<Card> cardsExcept(TaskList list, Card excluded) {
		List<Card> others = new ArrayList<>(cards.findByListIdOrderByPositionAsc(list.getId()));
		others.removeIf(card -> card.getId().equals(excluded.getId()));
		return others;
	}

	private static void renumber(List<Card> ordered) {
		for (int i = 0; i < ordered.size(); i++) {
			ordered.get(i).setPosition(i);
		}
	}

	private Card getCard(Long cardId) {
		return cards.findById(cardId)
			.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "タスクがありません"));
	}

	/** 受け取った内容を、タスクに書き込む。 */
	private void apply(Card card, CardRequest request) {
		card.setTitle(request.title());
		card.setDescription(request.description());
		card.setDueDate(request.dueDate());
		card.setPriority(toPriority(request.priority()));
		List<Label> selected = findLabels(request.labelIds());
		card.getLabels().clear();
		card.getLabels().addAll(selected);
	}

	/** 受け取るのは小文字 (high など)。値の範囲は、CardRequest で検査済み。 */
	private static Priority toPriority(String text) {
		return text == null ? null : Priority.valueOf(text.toUpperCase(Locale.ROOT));
	}

	private List<Label> findLabels(Set<Long> labelIds) {
		List<Label> found = labels.findAllById(labelIds);
		if (found.size() != labelIds.size()) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "ラベルがありません");
		}
		return found;
	}

}
