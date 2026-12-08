package com.example.taskmanagement.service;

import java.util.List;

import com.example.taskmanagement.dto.BoardDetailResponse;
import com.example.taskmanagement.dto.BoardResponse;
import com.example.taskmanagement.dto.ListResponse;
import com.example.taskmanagement.entity.Board;
import com.example.taskmanagement.entity.TaskList;
import com.example.taskmanagement.repository.BoardRepository;
import com.example.taskmanagement.repository.TaskListRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/** ボードの読み取り、登録、変更、削除。 */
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
		Board board = getBoard(boardId);
		List<ListResponse> boardLists = lists.findByBoardIdOrderByPositionAsc(boardId).stream()
			.map(ListResponse::from)
			.toList();
		return new BoardDetailResponse(board.getId(), board.getName(), boardLists);
	}

	/** クラス全体は読み取り専用なので、書き込むメソッドには @Transactional を付け直す。 */
	@Transactional
	public BoardResponse create(String name) {
		return BoardResponse.from(boards.save(new Board(name)));
	}

	/** 読み込んだエンティティを書き換えると、トランザクションの終わりに DB へ反映される。 */
	@Transactional
	public BoardResponse rename(Long boardId, String name) {
		Board board = getBoard(boardId);
		board.setName(name);
		return BoardResponse.from(board);
	}

	/** 中のリストとタスクは、データベースの ON DELETE CASCADE で一緒に消える。 */
	@Transactional
	public void delete(Long boardId) {
		boards.delete(getBoard(boardId));
	}

	/** ボードの右端にリストを追加する。 */
	@Transactional
	public ListResponse createList(Long boardId, String name) {
		Board board = getBoard(boardId);
		int position = lists.findFirstByBoardIdOrderByPositionDesc(boardId)
			.map(last -> last.getPosition() + 1)
			.orElse(0);
		return ListResponse.from(lists.save(new TaskList(board, name, position)));
	}

	private Board getBoard(Long boardId) {
		return boards.findById(boardId)
			.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "ボードがありません"));
	}

}
