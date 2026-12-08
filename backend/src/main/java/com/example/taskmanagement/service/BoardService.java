package com.example.taskmanagement.service;

import java.util.List;

import com.example.taskmanagement.dto.BoardDetailResponse;
import com.example.taskmanagement.dto.BoardResponse;
import com.example.taskmanagement.dto.ListResponse;
import com.example.taskmanagement.entity.Board;
import com.example.taskmanagement.repository.BoardRepository;
import com.example.taskmanagement.repository.TaskListRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/** ボードの読み取り。 */
@Service
@Transactional(readOnly = true)
public class BoardService {

	private final BoardRepository boards;

	private final TaskListRepository lists;

	public BoardService(BoardRepository boards, TaskListRepository lists) {
		this.boards = boards;
		this.lists = lists;
	}

	public List<BoardResponse> findAll() {
		return boards.findAllByOrderByCreatedAtAscIdAsc().stream()
			.map(BoardResponse::from)
			.toList();
	}

	public BoardDetailResponse findById(Long boardId) {
		Board board = boards.findById(boardId)
			.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "ボードがありません"));
		List<ListResponse> boardLists = lists.findByBoardIdOrderByPositionAsc(boardId).stream()
			.map(ListResponse::from)
			.toList();
		return new BoardDetailResponse(board.getId(), board.getName(), boardLists);
	}

}
