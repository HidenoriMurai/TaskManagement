package com.example.taskmanagement.service;

import com.example.taskmanagement.dto.ListResponse;
import com.example.taskmanagement.entity.TaskList;
import com.example.taskmanagement.repository.TaskListRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/** リストの変更。 */
@Service
@Transactional
public class ListService {

	private final TaskListRepository lists;

	public ListService(TaskListRepository lists) {
		this.lists = lists;
	}

	public ListResponse rename(Long listId, String name) {
		TaskList list = getList(listId);
		list.setName(name);
		return ListResponse.from(list);
	}

	private TaskList getList(Long listId) {
		return lists.findById(listId)
			.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "リストがありません"));
	}

}
