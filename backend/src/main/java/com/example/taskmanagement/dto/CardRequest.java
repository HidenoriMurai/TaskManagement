package com.example.taskmanagement.dto;

import java.time.LocalDate;
import java.util.Set;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * タスクを登録、変更するときに受け取る形。必須はタイトルだけ (F-21)。
 * タイトルは 1〜100 文字 (N-04)。期限は「2026-12-31」の形で受け取る。
 */
public record CardRequest(
		@NotBlank @Size(max = 100) String title,
		String description,
		LocalDate dueDate,
		@Pattern(regexp = "high|medium|low") String priority,
		Set<@NotNull Long> labelIds) {

	public CardRequest {
		// NameRequest と同じく、全角空白も取り除いてから検査する
		title = title == null ? null : title.strip();
		// 空白だけの説明文は「なし」にする。中身がある場合は、改行や字下げをそのまま残す
		description = description == null || description.isBlank() ? null : description;
		labelIds = labelIds == null ? Set.of() : labelIds;
	}

}
