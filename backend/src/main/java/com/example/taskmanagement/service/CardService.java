package com.example.taskmanagement.service;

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
 * タスクの読み取りと登録。ラベルなどは使う時に DB から読むので、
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
		return cards.findById(cardId)
			.map(CardResponse::from)
			.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "タスクがありません"));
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
		card.setDescription(request.description());
		card.setDueDate(request.dueDate());
		card.setPriority(toPriority(request.priority()));
		card.getLabels().addAll(findLabels(request.labelIds()));
		return CardResponse.from(cards.save(card));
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
