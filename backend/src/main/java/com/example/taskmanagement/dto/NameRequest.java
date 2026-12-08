package com.example.taskmanagement.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** ボードやリストを登録、変更するときに受け取る形。名前は 1〜100 文字 (N-04)。 */
public record NameRequest(@NotBlank @Size(max = 100) String name) {

	public NameRequest {
		// 検査の前に、前後の空白を取り除く。@NotBlank だけでは、全角空白を通してしまう
		name = name == null ? null : Spaces.strip(name);
	}

}
