package com.example.taskmanagement.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** タスクを登録するときに受け取る形。タイトルは 1〜100 文字 (N-04)。 */
public record CardRequest(@NotBlank @Size(max = 100) String title) {

	public CardRequest {
		// NameRequest と同じく、全角空白も取り除いてから検査する
		title = title == null ? null : title.strip();
	}

}
