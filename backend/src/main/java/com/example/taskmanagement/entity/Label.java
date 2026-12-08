package com.example.taskmanagement.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** ラベル (labels テーブルの 1 行)。6 色は Flyway で登録するので、アプリからは追加しない。 */
@Entity
@Table(name = "labels")
public class Label {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(nullable = false, unique = true, length = 20)
	private String color;

	protected Label() {
	}

	public Long getId() {
		return id;
	}

	public String getColor() {
		return color;
	}

}
