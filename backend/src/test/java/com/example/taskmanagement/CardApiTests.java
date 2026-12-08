package com.example.taskmanagement;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.jdbc.Sql;
import org.springframework.test.json.JsonCompareMode;
import org.springframework.test.web.servlet.MockMvc;

/**
 * タスクの読み取り API のテスト。各テストの前にテストデータを入れ直す。
 * 本番と同じ条件で読み込み漏れに気づけるように、テストには @Transactional を付けない。
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Sql("/sample-data.sql")
class CardApiTests {

	@Autowired
	MockMvc mvc;

	@Autowired
	JdbcTemplate jdbc;

	@Test
	void listReturnsCardsInTheList() throws Exception {
		mvc.perform(get("/api/lists/1/cards"))
			.andExpect(status().isOk())
			.andExpect(content().json("""
					[
					  {"id": 1, "listId": 1, "title": "画面設計をする", "description": null,
					   "dueDate": "2026-12-11", "priority": "medium", "position": 0,
					   "labels": [{"id": 5, "color": "blue"}]},
					  {"id": 2, "listId": 1, "title": "技術を選ぶ", "description": null,
					   "dueDate": null, "priority": "low", "position": 1, "labels": []}
					]
					""", JsonCompareMode.STRICT));
	}

	@Test
	void listIsOrderedByPosition() throws Exception {
		jdbc.update("UPDATE cards SET position = 1 - position WHERE list_id = 1");

		mvc.perform(get("/api/lists/1/cards"))
			.andExpect(jsonPath("$[0].id").value(2))
			.andExpect(jsonPath("$[1].id").value(1));
	}

	@Test
	void emptyListReturnsEmptyArray() throws Exception {
		mvc.perform(get("/api/lists/5/cards"))
			.andExpect(status().isOk())
			.andExpect(content().json("[]", JsonCompareMode.STRICT));
	}

	@Test
	void unknownListReturnsNotFound() throws Exception {
		mvc.perform(get("/api/lists/999/cards"))
			.andExpect(status().isNotFound());
	}

	@Test
	void cardIsReturnedWithItsLabels() throws Exception {
		mvc.perform(get("/api/cards/3"))
			.andExpect(status().isOk())
			.andExpect(content().json("""
					{"id": 3, "listId": 2, "title": "要件定義書を書く",
					 "description": "目的、画面、機能、データをまとめる。",
					 "dueDate": "2026-12-05", "priority": "high", "position": 0,
					 "labels": [{"id": 1, "color": "red"}, {"id": 4, "color": "green"}]}
					""", JsonCompareMode.STRICT));
	}

	@Test
	void emptyValuesAreReturnedAsNull() throws Exception {
		mvc.perform(get("/api/cards/4"))
			.andExpect(status().isOk())
			.andExpect(content().json("""
					{"id": 4, "listId": 3, "title": "リポジトリを作る", "description": null,
					 "dueDate": null, "priority": null, "position": 0,
					 "labels": [{"id": 4, "color": "green"}]}
					""", JsonCompareMode.STRICT));
	}

	@Test
	void unknownCardReturnsNotFound() throws Exception {
		mvc.perform(get("/api/cards/999"))
			.andExpect(status().isNotFound());
	}

}
