package com.example.taskmanagement.dto;

import com.example.taskmanagement.entity.TaskList;

/** API が返すリスト 1 件の形。並び順は、配列の順番で表す。 */
public record ListResponse(Long id, String name) {

	public static ListResponse from(TaskList list) {
		return new ListResponse(list.getId(), list.getName());
	}

}
