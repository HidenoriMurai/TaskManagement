package com.example.taskmanagement.service;

import java.util.ArrayList;
import java.util.List;

import com.example.taskmanagement.dto.ListResponse;
import com.example.taskmanagement.entity.TaskList;
import com.example.taskmanagement.repository.TaskListRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/** リストの名前の変更、移動、削除。 */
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

	/** 末尾より大きい position は、末尾にする。同じボードのリストの番号は、0 から振り直す。 */
	public ListResponse move(Long listId, int position) {
		TaskList list = getList(listId);
		List<TaskList> ordered = new ArrayList<>(lists.findByBoardIdOrderByPositionAsc(list.getBoard().getId()));
		ordered.remove(list);
		ordered.add(Math.min(position, ordered.size()), list);
		for (int i = 0; i < ordered.size(); i++) {
			ordered.get(i).setPosition(i);
		}
		return ListResponse.from(list);
	}

	/**
	 * 中のタスクは、データベースの ON DELETE CASCADE で一緒に消える。<br>
	 * 残るリストの番号は詰めない。順番は変わらず、次の移動で振り直す。
	 */
	public void delete(Long listId) {
		lists.delete(getList(listId));
	}

	private TaskList getList(Long listId) {
		return lists.findById(listId).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "リストがありません"));
	}

}
