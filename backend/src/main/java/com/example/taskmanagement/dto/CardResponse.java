package com.example.taskmanagement.dto;

import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;

import com.example.taskmanagement.entity.Card;
import com.example.taskmanagement.entity.Priority;

/**
 * API が返すタスク 1 件の形。エンティティをそのまま返さないことで、
 * テーブルの作りを変えても API の形を保てる。
 */
public record CardResponse(
		Long id,
		Long listId,
		String title,
		String description,
		LocalDate dueDate,
		String priority,
		int position,
		List<LabelResponse> labels) {

	public static CardResponse from(Card card) {
		List<LabelResponse> labels = card.getLabels().stream()
			.map(LabelResponse::from)
			.sorted(Comparator.comparing(LabelResponse::id))
			.toList();
		return new CardResponse(card.getId(), card.getList().getId(), card.getTitle(), card.getDescription(),
				card.getDueDate(), toText(card.getPriority()), card.getPosition(), labels);
	}

	/** DB と同じ小文字 (high、medium、low) にする。null は「なし」。 */
	private static String toText(Priority priority) {
		return priority == null ? null : priority.name().toLowerCase(Locale.ROOT);
	}

}
