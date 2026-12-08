package com.example.taskmanagement.entity;

import java.time.LocalDate;
import java.util.LinkedHashSet;
import java.util.Set;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

/** タスク (cards テーブルの 1 行)。 */
@Entity
@Table(name = "cards")
public class Card {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	/** 所属リスト。 */
	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "list_id", nullable = false)
	private TaskList list;

	@Column(nullable = false, length = 100)
	private String title;

	@Column(columnDefinition = "text")
	private String description;

	private LocalDate dueDate;

	/** null は「なし」。DB の値との変換は PriorityConverter が行う。 */
	@Column(length = 10)
	private Priority priority;

	@Column(nullable = false)
	private int position;

	/** 付いているラベル。中間テーブル card_labels を JPA が読み書きする。 */
	@ManyToMany
	@JoinTable(name = "card_labels",
			joinColumns = @JoinColumn(name = "card_id"),
			inverseJoinColumns = @JoinColumn(name = "label_id"))
	private Set<Label> labels = new LinkedHashSet<>();

	protected Card() {
	}

	public Card(TaskList list, String title, int position) {
		this.list = list;
		this.title = title;
		this.position = position;
	}

	public Long getId() {
		return id;
	}

	public TaskList getList() {
		return list;
	}

	public void setList(TaskList list) {
		this.list = list;
	}

	public String getTitle() {
		return title;
	}

	public void setTitle(String title) {
		this.title = title;
	}

	public String getDescription() {
		return description;
	}

	public void setDescription(String description) {
		this.description = description;
	}

	public LocalDate getDueDate() {
		return dueDate;
	}

	public void setDueDate(LocalDate dueDate) {
		this.dueDate = dueDate;
	}

	public Priority getPriority() {
		return priority;
	}

	public void setPriority(Priority priority) {
		this.priority = priority;
	}

	public int getPosition() {
		return position;
	}

	public void setPosition(int position) {
		this.position = position;
	}

	public Set<Label> getLabels() {
		return labels;
	}

}
