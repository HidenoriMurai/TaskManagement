package com.example.taskmanagement.dto;

import com.example.taskmanagement.entity.Board;

/** ボード一覧で返す 1 件の形。 */
public record BoardResponse(Long id, String name) {

	public static BoardResponse from(Board board) {
		return new BoardResponse(board.getId(), board.getName());
	}

}
