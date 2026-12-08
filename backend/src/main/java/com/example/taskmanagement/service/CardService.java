package com.example.taskmanagement.service;

import java.util.List;

import com.example.taskmanagement.dto.CardResponse;
import com.example.taskmanagement.entity.Card;
import com.example.taskmanagement.entity.TaskList;
import com.example.taskmanagement.repository.CardRepository;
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

	public CardService(CardRepository cards, TaskListRepository lists) {
		this.cards = cards;
		this.lists = lists;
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
	public CardResponse create(Long listId, String title) {
		TaskList list = lists.findById(listId)
			.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "リストがありません"));
		int position = cards.findFirstByListIdOrderByPositionDesc(listId)
			.map(last -> last.getPosition() + 1)
			.orElse(0);
		return CardResponse.from(cards.save(new Card(list, title, position)));
	}

}
