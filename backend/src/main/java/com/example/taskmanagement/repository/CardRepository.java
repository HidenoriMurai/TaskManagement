package com.example.taskmanagement.repository;

import java.util.List;

import com.example.taskmanagement.entity.Card;

import org.springframework.data.jpa.repository.JpaRepository;

public interface CardRepository extends JpaRepository<Card, Long> {

	/** リスト内のタスクを、上から順に取得する。 */
	List<Card> findByListIdOrderByPositionAsc(Long listId);

}
