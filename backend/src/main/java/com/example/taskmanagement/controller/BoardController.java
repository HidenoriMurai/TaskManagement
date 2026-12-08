package com.example.taskmanagement.controller;

import java.util.List;

import com.example.taskmanagement.dto.BoardDetailResponse;
import com.example.taskmanagement.dto.BoardResponse;
import com.example.taskmanagement.service.BoardService;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** ボードの API。仕様は docs/api.md にある。 */
@RestController
@RequestMapping("/api/boards")
public class BoardController {

	private final BoardService boardService;

	public BoardController(BoardService boardService) {
		this.boardService = boardService;
	}

	@GetMapping
	public List<BoardResponse> findAll() {
		return boardService.findAll();
	}

	@GetMapping("/{boardId}")
	public BoardDetailResponse findById(@PathVariable Long boardId) {
		return boardService.findById(boardId);
	}

}
