package com.example.taskmanagement;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDate;

import com.example.taskmanagement.entity.Board;
import com.example.taskmanagement.entity.Card;
import com.example.taskmanagement.entity.Label;
import com.example.taskmanagement.entity.Priority;
import com.example.taskmanagement.entity.TaskList;
import com.example.taskmanagement.repository.BoardRepository;
import com.example.taskmanagement.repository.CardRepository;
import com.example.taskmanagement.repository.LabelRepository;
import com.example.taskmanagement.repository.TaskListRepository;

import jakarta.persistence.EntityManager;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.context.annotation.Import;

/** 各テストで書いたデータは、テストの終わりに取り消される。 */
@DataJpaTest
@Import(TestcontainersConfiguration.class)
class RepositoryTests {

	@Autowired
	BoardRepository boards;

	@Autowired
	TaskListRepository lists;

	@Autowired
	CardRepository cards;

	@Autowired
	LabelRepository labels;

	@Autowired
	EntityManager entityManager;

	@Test
	void sixLabelsAreRegistered() {
		assertThat(labels.findAllByOrderByIdAsc())
			.extracting(Label::getColor)
			.containsExactly("red", "orange", "yellow", "green", "blue", "purple");
	}

	@Test
	void savedCardCanBeReadBack() {
		Board board = boards.save(new Board("個人開発"));
		TaskList list = lists.save(new TaskList(board, "未着手", 0));
		Card card = new Card(list, "要件定義書を書く", 0);
		card.setDescription("目的と画面をまとめる");
		card.setDueDate(LocalDate.of(2026, 12, 31));
		card.setPriority(Priority.HIGH);
		card.getLabels().add(labels.findAllByOrderByIdAsc().getFirst());
		Long cardId = cards.save(card).getId();
		reload();

		Card found = cards.findById(cardId).orElseThrow();
		assertThat(found.getTitle()).isEqualTo("要件定義書を書く");
		assertThat(found.getDescription()).isEqualTo("目的と画面をまとめる");
		assertThat(found.getDueDate()).isEqualTo(LocalDate.of(2026, 12, 31));
		assertThat(found.getPriority()).isEqualTo(Priority.HIGH);
		assertThat(found.getLabels()).extracting(Label::getColor).containsExactly("red");
		assertThat(found.getList().getBoard().getCreatedAt()).isNotNull();
		assertThat(entityManager.createNativeQuery("SELECT priority FROM cards").getSingleResult())
			.isEqualTo("high");
	}

	@Test
	void listsAndCardsAreOrderedByPosition() {
		Board board = boards.save(new Board("引っ越し"));
		TaskList second = lists.save(new TaskList(board, "作業中", 1));
		TaskList first = lists.save(new TaskList(board, "未着手", 0));
		cards.save(new Card(first, "下のタスク", 1));
		cards.save(new Card(first, "上のタスク", 0));
		reload();

		assertThat(lists.findByBoardIdOrderByPositionAsc(board.getId()))
			.extracting(TaskList::getId)
			.containsExactly(first.getId(), second.getId());
		assertThat(cards.findByListIdOrderByPositionAsc(first.getId()))
			.extracting(Card::getTitle)
			.containsExactly("上のタスク", "下のタスク");
	}

	@Test
	void deletingBoardAlsoDeletesItsContents() {
		Board board = boards.save(new Board("消すボード"));
		TaskList list = lists.save(new TaskList(board, "未着手", 0));
		Card card = new Card(list, "消すタスク", 0);
		card.getLabels().add(labels.findAllByOrderByIdAsc().getFirst());
		cards.save(card);
		reload();

		boards.deleteById(board.getId());
		reload();

		assertThat(lists.count()).isZero();
		assertThat(cards.count()).isZero();
		assertThat(entityManager.createNativeQuery("SELECT count(*) FROM card_labels").getSingleResult())
			.isEqualTo(0L);
		assertThat(labels.count()).isEqualTo(6);
	}

	/** DB に書き出してからメモリ上の控えを捨て、次の取得で DB を読むようにする。 */
	private void reload() {
		entityManager.flush();
		entityManager.clear();
	}

}
