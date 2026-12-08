package com.example.taskmanagement;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.jdbc.Sql;
import org.springframework.test.json.JsonCompareMode;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

/** ボードの API のテスト。各テストの前にテストデータを入れ直す。 */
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

	@Test
	void boardIsCreatedAtTheEnd() throws Exception {
		postName("/api/boards", "  読書  ")
			.andExpect(status().isCreated())
			.andExpect(content().json("""
					{"id": 4, "name": "読書"}
					""", JsonCompareMode.STRICT));

		mvc.perform(get("/api/boards"))
			.andExpect(jsonPath("$[3].name").value("読書"));
	}

	@Test
	void nameOfMaxLengthIsAccepted() throws Exception {
		postName("/api/boards", "あ".repeat(100))
			.andExpect(status().isCreated());
	}

	/** \u3000 は全角空白。 */
	@ParameterizedTest
	@ValueSource(strings = { "", "   ", "\u3000\u3000" })
	void blankBoardNameIsRejected(String name) throws Exception {
		postName("/api/boards", name)
			.andExpect(status().isBadRequest());

		assertThat(count("boards")).isEqualTo(3);
	}

	@Test
	void tooLongBoardNameIsRejected() throws Exception {
		postName("/api/boards", "あ".repeat(101))
			.andExpect(status().isBadRequest());

		assertThat(count("boards")).isEqualTo(3);
	}

	@Test
	void missingBoardNameIsRejected() throws Exception {
		mvc.perform(post("/api/boards").contentType(MediaType.APPLICATION_JSON).content("{}"))
			.andExpect(status().isBadRequest());
	}

	@Test
	void listIsCreatedAtTheRightEnd() throws Exception {
		postName("/api/boards/1/lists", "保留")
			.andExpect(status().isCreated())
			.andExpect(content().json("""
					{"id": 6, "name": "保留"}
					""", JsonCompareMode.STRICT));

		assertThat(positionOfList(6)).isEqualTo(3);
		mvc.perform(get("/api/boards/1"))
			.andExpect(jsonPath("$.lists[3].name").value("保留"));
	}

	@Test
	void firstListOfBoardStartsAtZero() throws Exception {
		postName("/api/boards/3/lists", "未着手")
			.andExpect(status().isCreated());

		assertThat(positionOfList(6)).isZero();
	}

	@Test
	void blankListNameIsRejected() throws Exception {
		postName("/api/boards/1/lists", "\u3000")
			.andExpect(status().isBadRequest());

		assertThat(count("lists")).isEqualTo(5);
	}

	@Test
	void listForUnknownBoardReturnsNotFound() throws Exception {
		postName("/api/boards/999/lists", "未着手")
			.andExpect(status().isNotFound());
	}

	@Test
	void boardIsRenamed() throws Exception {
		putName("/api/boards/2", "\u3000新居 ")
			.andExpect(status().isOk())
			.andExpect(content().json("""
					{"id": 2, "name": "新居"}
					""", JsonCompareMode.STRICT));

		mvc.perform(get("/api/boards/2"))
			.andExpect(jsonPath("$.name").value("新居"));
	}

	@Test
	void listIsRenamed() throws Exception {
		putName("/api/lists/2", " 進行中 ")
			.andExpect(status().isOk())
			.andExpect(content().json("""
					{"id": 2, "name": "進行中"}
					""", JsonCompareMode.STRICT));

		mvc.perform(get("/api/boards/1"))
			.andExpect(jsonPath("$.lists[1].name").value("進行中"));
	}

	@ParameterizedTest
	@ValueSource(strings = { "/api/boards/1", "/api/lists/1" })
	void invalidNewNameIsRejected(String path) throws Exception {
		putName(path, "\u3000").andExpect(status().isBadRequest());
		putName(path, "あ".repeat(101)).andExpect(status().isBadRequest());

		mvc.perform(get("/api/boards/1"))
			.andExpect(jsonPath("$.name").value("個人開発"))
			.andExpect(jsonPath("$.lists[0].name").value("未着手"));
	}

	@ParameterizedTest
	@ValueSource(strings = { "/api/boards/999", "/api/lists/999" })
	void renamingUnknownItemReturnsNotFound(String path) throws Exception {
		putName(path, "新居")
			.andExpect(status().isNotFound());
	}

	@ParameterizedTest
	@CsvSource({ "3, 0, '3,1,2'", "1, 1, '2,1,3'", "1, 99, '2,3,1'" })
	void listIsMoved(long listId, int position, String expectedIds) throws Exception {
		putJson("/api/lists/" + listId + "/position", "{\"position\": " + position + "}")
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.id").value(listId));

		assertThat(jdbc.queryForObject(
				"SELECT string_agg(id::text, ',' ORDER BY position) FROM lists WHERE board_id = 1", String.class))
			.isEqualTo(expectedIds);
		assertThat(jdbc.queryForObject(
				"SELECT string_agg(position::text, ',' ORDER BY position) FROM lists WHERE board_id = 1", String.class))
			.isEqualTo("0,1,2");
	}

	@ParameterizedTest
	@ValueSource(strings = { "{}", "{\"position\": -1}" })
	void invalidListPositionIsRejected(String json) throws Exception {
		putJson("/api/lists/1/position", json)
			.andExpect(status().isBadRequest());
	}

	@Test
	void movingUnknownListReturnsNotFound() throws Exception {
		putJson("/api/lists/999/position", "{\"position\": 0}")
			.andExpect(status().isNotFound());
	}

	@Test
	void boardIsDeletedWithItsContents() throws Exception {
		mvc.perform(delete("/api/boards/1"))
			.andExpect(status().isNoContent());

		assertRemaining(2, 2, 2, 1);
	}

	@Test
	void listIsDeletedWithItsCards() throws Exception {
		mvc.perform(delete("/api/lists/1"))
			.andExpect(status().isNoContent());

		assertRemaining(3, 4, 4, 4);
		mvc.perform(get("/api/boards/1"))
			.andExpect(jsonPath("$.lists[0].id").value(2))
			.andExpect(jsonPath("$.lists[1].id").value(3));
	}

	@ParameterizedTest
	@ValueSource(strings = { "/api/boards/999", "/api/lists/999" })
	void deletingUnknownItemReturnsNotFound(String path) throws Exception {
		mvc.perform(delete(path))
			.andExpect(status().isNotFound());

		assertRemaining(3, 5, 6, 5);
	}

	/** 残っている件数を確かめる。ラベル 6 色は、何を削除しても残る。 */
	private void assertRemaining(int boards, int lists, int cards, int assignedLabels) {
		assertThat(count("boards")).isEqualTo(boards);
		assertThat(count("lists")).isEqualTo(lists);
		assertThat(count("cards")).isEqualTo(cards);
		assertThat(count("card_labels")).isEqualTo(assignedLabels);
		assertThat(count("labels")).isEqualTo(6);
	}

	private int positionOfList(long listId) {
		return jdbc.queryForObject("SELECT position FROM lists WHERE id = ?", Integer.class, listId);
	}

	/** 名前だけの JSON を送る。テストの名前には、引用符などの JSON の記号を含めない。 */
	private ResultActions postName(String path, String name) throws Exception {
		return mvc.perform(post(path).contentType(MediaType.APPLICATION_JSON)
			.content("{\"name\": \"" + name + "\"}"));
	}

	private ResultActions putName(String path, String name) throws Exception {
		return putJson(path, "{\"name\": \"" + name + "\"}");
	}

	private ResultActions putJson(String path, String json) throws Exception {
		return mvc.perform(put(path).contentType(MediaType.APPLICATION_JSON).content(json));
	}

	private int count(String table) {
		return jdbc.queryForObject("SELECT count(*) FROM " + table, Integer.class);
	}

}
