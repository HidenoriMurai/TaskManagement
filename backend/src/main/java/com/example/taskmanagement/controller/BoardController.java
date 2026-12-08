package com.example.taskmanagement.controller;

import java.util.List;

import com.example.taskmanagement.dto.BoardDetailResponse;
import com.example.taskmanagement.dto.BoardResponse;
import com.example.taskmanagement.dto.ListResponse;
import com.example.taskmanagement.dto.NameRequest;
import com.example.taskmanagement.service.BoardService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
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

	/** 入力を {@code @Valid} で検査し、不正なら 400 を返す。 */
	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	public BoardResponse create(@Valid @RequestBody NameRequest request) {
		return boardService.create(request.name());
	}

	/** 名前を変更する。 */
	@PutMapping("/{boardId}")
	public BoardResponse rename(@PathVariable Long boardId, @Valid @RequestBody NameRequest request) {
		return boardService.rename(boardId, request.name());
	}

	/** 中のリストとタスクも一緒に削除する。204 は「成功。返す内容はない」という応答。 */
	@DeleteMapping("/{boardId}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void delete(@PathVariable Long boardId) {
		boardService.delete(boardId);
	}

	@PostMapping("/{boardId}/lists")
	@ResponseStatus(HttpStatus.CREATED)
	public ListResponse createList(@PathVariable Long boardId, @Valid @RequestBody NameRequest request) {
		return boardService.createList(boardId, request.name());
	}

}
