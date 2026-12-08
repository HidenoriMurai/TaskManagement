package com.example.taskmanagement.dto;

import com.example.taskmanagement.entity.Label;

/** API が返すラベル 1 件の形。 */
public record LabelResponse(Long id, String color) {

	public static LabelResponse from(Label label) {
		return new LabelResponse(label.getId(), label.getColor());
	}

}
