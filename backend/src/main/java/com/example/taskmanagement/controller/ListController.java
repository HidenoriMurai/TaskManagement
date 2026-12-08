package com.example.taskmanagement.controller;

import com.example.taskmanagement.dto.ListPositionRequest;
import com.example.taskmanagement.dto.ListResponse;
import com.example.taskmanagement.dto.NameRequest;
import com.example.taskmanagement.service.ListService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** リストの API。追加は、ボードの API にある。仕様は docs/api.md にある。 */
@RestController
@RequestMapping("/api/lists")
public class ListController {

	private final ListService listService;

	public ListController(ListService listService) {
		this.listService = listService;
	}

	/** 名前を変更する。 */
	@PutMapping("/{listId}")
	public ListResponse rename(@PathVariable Long listId, @Valid @RequestBody NameRequest request) {
		return listService.rename(listId, request.name());
	}

	/** 中のタスクも一緒に削除する。 */
	@DeleteMapping("/{listId}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void delete(@PathVariable Long listId) {
		listService.delete(listId);
	}

	/** ボード内で左右の順番を変える。 */
	@PutMapping("/{listId}/position")
	public ListResponse move(@PathVariable Long listId, @Valid @RequestBody ListPositionRequest request) {
		return listService.move(listId, request.position());
	}

}
