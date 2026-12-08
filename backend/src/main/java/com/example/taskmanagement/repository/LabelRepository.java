package com.example.taskmanagement.repository;

import java.util.List;

import com.example.taskmanagement.entity.Label;

import org.springframework.data.jpa.repository.JpaRepository;

public interface LabelRepository extends JpaRepository<Label, Long> {

	List<Label> findAllByOrderByIdAsc();

}
