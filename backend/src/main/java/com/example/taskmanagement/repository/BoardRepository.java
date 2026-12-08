package com.example.taskmanagement.repository;

import java.util.List;

import com.example.taskmanagement.entity.Board;

import org.springframework.data.jpa.repository.JpaRepository;

/** save、findById、deleteById などは、JpaRepository が用意している。 */
public interface BoardRepository extends JpaRepository<Board, Long> {

	/** 作成順に全件を取得する。メソッド名から、Spring が SQL を組み立てる。 */
	List<Board> findAllByOrderByCreatedAtAscIdAsc();

}
