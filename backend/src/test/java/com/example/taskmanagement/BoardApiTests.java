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

/** ボードの読み取り API のテスト。各テストの前にテストデータを入れ直す。 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Sql("/sample-data.sql")
class BoardApiTests {

	@Autowired
	MockMvc mvc;

	@Autowired
	JdbcTemplate jdbc;

	@Test
	void boardsAreReturnedInCreatedOrder() throws Exception {
		mvc.perform(get("/api/boards"))
			.andExpect(status().isOk())
			.andExpect(content().json("""
					[{"id": 1, "name": "個人開発"},
					 {"id": 2, "name": "引っ越し"},
					 {"id": 3, "name": "資格の勉強"}]
					""", JsonCompareMode.STRICT));
	}

	@Test
	void noBoardsReturnsEmptyArray() throws Exception {
		jdbc.update("DELETE FROM boards");

		mvc.perform(get("/api/boards"))
			.andExpect(status().isOk())
			.andExpect(content().json("[]", JsonCompareMode.STRICT));
	}

	@Test
	void boardIsReturnedWithItsLists() throws Exception {
		mvc.perform(get("/api/boards/1"))
			.andExpect(status().isOk())
			.andExpect(content().json("""
					{"id": 1, "name": "個人開発",
					 "lists": [{"id": 1, "name": "未着手"},
					           {"id": 2, "name": "作業中"},
					           {"id": 3, "name": "完了"}]}
					""", JsonCompareMode.STRICT));
	}

	@Test
	void listsAreOrderedByPosition() throws Exception {
		jdbc.update("UPDATE lists SET position = 2 - position WHERE board_id = 1");

		mvc.perform(get("/api/boards/1"))
			.andExpect(jsonPath("$.lists[0].id").value(3))
			.andExpect(jsonPath("$.lists[2].id").value(1));
	}

	@Test
	void boardWithoutListsReturnsEmptyLists() throws Exception {
		mvc.perform(get("/api/boards/3"))
			.andExpect(status().isOk())
			.andExpect(content().json("""
					{"id": 3, "name": "資格の勉強", "lists": []}
					""", JsonCompareMode.STRICT));
	}

	@Test
	void unknownBoardReturnsNotFound() throws Exception {
		mvc.perform(get("/api/boards/999"))
			.andExpect(status().isNotFound());
	}

}
