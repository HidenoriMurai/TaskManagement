package com.example.taskmanagement.repository;

import java.util.List;
import java.util.Optional;

import com.example.taskmanagement.entity.TaskList;

import org.springframework.data.jpa.repository.JpaRepository;

public interface TaskListRepository extends JpaRepository<TaskList, Long> {

	/** ボード内のリストを、左から順に取得する。 */
	List<TaskList> findByBoardIdOrderByPositionAsc(Long boardId);

	/** ボード内の右端 (position が最大) のリスト。リストがなければ空。 */
	Optional<TaskList> findFirstByBoardIdOrderByPositionDesc(Long boardId);

}
