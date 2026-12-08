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

/**
 * タスクの API のテスト。各テストの前にテストデータを入れ直す。<br>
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
		mvc.perform(get("/api/lists/1/cards")).andExpect(status().isOk()).andExpect(content().json("""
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
		mvc.perform(get("/api/lists/999/cards")).andExpect(status().isNotFound());
	}

	@Test
	void cardIsReturnedWithItsLabels() throws Exception {
		mvc.perform(get("/api/cards/3")).andExpect(status().isOk()).andExpect(content().json("""
				{"id": 3, "listId": 2, "title": "要件定義書を書く",
				 "description": "目的、画面、機能、データをまとめる。",
				 "dueDate": "2026-12-05", "priority": "high", "position": 0,
				 "labels": [{"id": 1, "color": "red"}, {"id": 4, "color": "green"}]}
				""", JsonCompareMode.STRICT));
	}

	@Test
	void emptyValuesAreReturnedAsNull() throws Exception {
		mvc.perform(get("/api/cards/4")).andExpect(status().isOk()).andExpect(content().json("""
				{"id": 4, "listId": 3, "title": "リポジトリを作る", "description": null,
				 "dueDate": null, "priority": null, "position": 0,
				 "labels": [{"id": 4, "color": "green"}]}
				""", JsonCompareMode.STRICT));
	}

	@Test
	void unknownCardReturnsNotFound() throws Exception {
		mvc.perform(get("/api/cards/999")).andExpect(status().isNotFound());
	}

	@Test
	void cardIsCreatedAtTheBottom() throws Exception {
		postTitle(1, "\u3000テストを書く ").andExpect(status().isCreated()).andExpect(content().json("""
				{"id": 7, "listId": 1, "title": "テストを書く", "description": null,
				 "dueDate": null, "priority": null, "position": 2, "labels": []}
				""", JsonCompareMode.STRICT));

		mvc.perform(get("/api/lists/1/cards")).andExpect(jsonPath("$[2].title").value("テストを書く"));
	}

	@Test
	void firstCardOfListStartsAtZero() throws Exception {
		postTitle(5, "荷造りをする").andExpect(status().isCreated()).andExpect(jsonPath("$.position").value(0));
	}

	@Test
	void invalidTitleIsRejected() throws Exception {
		postTitle(1, "\u3000").andExpect(status().isBadRequest());
		postTitle(1, "あ".repeat(101)).andExpect(status().isBadRequest());

		assertThat(jdbc.queryForObject("SELECT count(*) FROM cards", Integer.class)).isEqualTo(6);
	}

	@Test
	void cardForUnknownListReturnsNotFound() throws Exception {
		postTitle(999, "荷造りをする").andExpect(status().isNotFound());
	}

	@Test
	void cardIsCreatedWithAllItems() throws Exception {
		String expected = """
				{"id": 7, "listId": 5, "title": "荷造りをする", "description": "本から詰める。\\n箱は 10 個。",
				 "dueDate": "2026-12-20", "priority": "high", "position": 0,
				 "labels": [{"id": 1, "color": "red"}, {"id": 5, "color": "blue"}]}
				""";

		postCard(5, """
				{"title": "荷造りをする", "description": "本から詰める。\\n箱は 10 個。",
				 "dueDate": "2026-12-20", "priority": "high", "labelIds": [5, 1, 5]}
				""").andExpect(status().isCreated()).andExpect(content().json(expected, JsonCompareMode.STRICT));

		// 取り直しても、同じ内容が保存されている
		mvc.perform(get("/api/cards/7")).andExpect(content().json(expected, JsonCompareMode.STRICT));
	}

	@Test
	void blankDescriptionIsSavedAsNull() throws Exception {
		postCard(5, """
				{"title": "荷造りをする", "description": " \\n\\u3000", "dueDate": null, "priority": null, "labelIds": []}
				""").andExpect(status().isCreated()).andExpect(jsonPath("$.description").doesNotExist());
	}

	@ParameterizedTest
	@ValueSource(strings = { "\"priority\": \"urgent\"", "\"dueDate\": \"2026-02-30\"", "\"labelIds\": [999]",
			"\"labelIds\": [null]" })
	void invalidItemIsRejected(String item) throws Exception {
		postCard(1, "{\"title\": \"荷造りをする\", " + item + "}").andExpect(status().isBadRequest());

		assertThat(jdbc.queryForObject("SELECT count(*) FROM cards", Integer.class)).isEqualTo(6);
	}

	/** 期限は「年-月-日」の文字だけを受け付ける。 */
	@ParameterizedTest
	@ValueSource(strings = { "5", "[2026, 12, 20]", "\"2026-12-20T10:00:00Z\"", "\"2026-12-20T10:00:00\"",
			"\"2026/12/20\"" })
	void dueDateInAnotherFormIsRejected(String dueDate) throws Exception {
		postCard(1, "{\"title\": \"荷造りをする\", \"dueDate\": " + dueDate + "}").andExpect(status().isBadRequest());

		assertThat(jdbc.queryForObject("SELECT count(*) FROM cards", Integer.class)).isEqualTo(6);
	}

	/** 改行しない空白 (U+00A0、U+2007、U+202F) も、空白として扱う (N-04)。 */
	@ParameterizedTest
	@ValueSource(strings = { "\u00a0", "\u2007", "\u202f", "\ufeff" })
	void noBreakSpaceIsTreatedAsSpace(String space) throws Exception {
		postTitle(1, space).andExpect(status().isBadRequest());

		postCard(5, "{\"title\": \"" + space + "荷造り" + space + "\", \"description\": \"" + space + "\"}")
			.andExpect(status().isCreated())
			.andExpect(jsonPath("$.title").value("荷造り"))
			.andExpect(jsonPath("$.description").doesNotExist());
	}

	@Test
	void cardIsUpdated() throws Exception {
		String expected = """
				{"id": 3, "listId": 2, "title": "仕様を直す", "description": "更新の分を書き足す。",
				 "dueDate": "2026-12-20", "priority": "low", "position": 0,
				 "labels": [{"id": 4, "color": "green"}, {"id": 6, "color": "purple"}]}
				""";

		putCard(3, """
				{"title": " 仕様を直す\\u3000", "description": "更新の分を書き足す。",
				 "dueDate": "2026-12-20", "priority": "low", "labelIds": [6, 4]}
				""").andExpect(status().isOk()).andExpect(content().json(expected, JsonCompareMode.STRICT));

		mvc.perform(get("/api/cards/3")).andExpect(content().json(expected, JsonCompareMode.STRICT));
	}

	@Test
	void omittedItemsAreCleared() throws Exception {
		putCard(3, """
				{"title": "要件定義書を書く"}
				""").andExpect(status().isOk());

		mvc.perform(get("/api/cards/3")).andExpect(content().json("""
				{"id": 3, "listId": 2, "title": "要件定義書を書く", "description": null,
				 "dueDate": null, "priority": null, "position": 0, "labels": []}
				""", JsonCompareMode.STRICT));
	}

	@ParameterizedTest
	@ValueSource(strings = { "{\"title\": \"\\u3000\"}", "{\"title\": \"直す\", \"priority\": \"urgent\"}",
			"{\"title\": \"直す\", \"labelIds\": [999]}" })
	void invalidUpdateChangesNothing(String json) throws Exception {
		putCard(3, json).andExpect(status().isBadRequest());

		mvc.perform(get("/api/cards/3"))
			.andExpect(jsonPath("$.title").value("要件定義書を書く"))
			.andExpect(jsonPath("$.labels.length()").value(2));
	}

	@Test
	void updatingUnknownCardReturnsNotFound() throws Exception {
		putCard(999, """
				{"title": "直す"}
				""").andExpect(status().isNotFound());
	}

	@Test
	void cardIsMovedWithinTheList() throws Exception {
		moveCard(2, 1, 0).andExpect(status().isOk()).andExpect(jsonPath("$.position").value(0));

		assertThat(cardsOfList(1)).isEqualTo("2:0,1:1");
	}

	@Test
	void cardIsMovedToAnotherList() throws Exception {
		moveCard(1, 2, 1).andExpect(status().isOk())
			.andExpect(jsonPath("$.listId").value(2))
			.andExpect(jsonPath("$.labels[0].color").value("blue"));

		assertThat(cardsOfList(1)).isEqualTo("2:0");
		assertThat(cardsOfList(2)).isEqualTo("3:0,1:1");
	}

	@Test
	void positionBeyondTheEndMeansTheBottom() throws Exception {
		moveCard(3, 1, 99).andExpect(status().isOk());

		assertThat(cardsOfList(1)).isEqualTo("1:0,2:1,3:2");
		assertThat(cardsOfList(2)).isNull();
	}

	/** リスト 4 は、別のボードのリスト。 */
	@ParameterizedTest
	@ValueSource(strings = { "{\"listId\": 4, \"position\": 0}", "{\"listId\": 999, \"position\": 0}",
			"{\"listId\": 2, \"position\": -1}", "{\"position\": 0}" })
	void invalidMoveChangesNothing(String json) throws Exception {
		mvc.perform(put("/api/cards/1/position").contentType(MediaType.APPLICATION_JSON).content(json))
			.andExpect(status().isBadRequest());

		assertThat(cardsOfList(1)).isEqualTo("1:0,2:1");
	}

	@Test
	void movingUnknownCardReturnsNotFound() throws Exception {
		moveCard(999, 1, 0).andExpect(status().isNotFound());
	}

	@Test
	void labelsAreReturnedInIdOrder() throws Exception {
		mvc.perform(get("/api/labels")).andExpect(status().isOk()).andExpect(content().json("""
				[{"id": 1, "color": "red"}, {"id": 2, "color": "orange"}, {"id": 3, "color": "yellow"},
				 {"id": 4, "color": "green"}, {"id": 5, "color": "blue"}, {"id": 6, "color": "purple"}]
				""", JsonCompareMode.STRICT));
	}

	@Test
	void cardIsDeletedWithItsLabelAssignments() throws Exception {
		mvc.perform(delete("/api/cards/3")).andExpect(status().isNoContent());

		mvc.perform(get("/api/cards/3")).andExpect(status().isNotFound());
		assertThat(jdbc.queryForObject("SELECT count(*) FROM cards", Integer.class)).isEqualTo(5);
		assertThat(jdbc.queryForObject("SELECT count(*) FROM card_labels", Integer.class)).isEqualTo(3);
		assertThat(jdbc.queryForObject("SELECT count(*) FROM labels", Integer.class)).isEqualTo(6);
	}

	@Test
	void deletingUnknownCardReturnsNotFound() throws Exception {
		mvc.perform(delete("/api/cards/999")).andExpect(status().isNotFound());

		assertThat(jdbc.queryForObject("SELECT count(*) FROM cards", Integer.class)).isEqualTo(6);
	}

	private ResultActions putCard(long cardId, String json) throws Exception {
		return mvc.perform(put("/api/cards/" + cardId).contentType(MediaType.APPLICATION_JSON).content(json));
	}

	private ResultActions moveCard(long cardId, long listId, int position) throws Exception {
		return mvc.perform(put("/api/cards/" + cardId + "/position").contentType(MediaType.APPLICATION_JSON)
			.content("{\"listId\": " + listId + ", \"position\": " + position + "}"));
	}

	/** リスト内のタスクを「id:position」の並びで返す。タスクがなければ null。 */
	private String cardsOfList(long listId) {
		return jdbc.queryForObject(
				"SELECT string_agg(id || ':' || position, ',' ORDER BY position) FROM cards WHERE list_id = ?",
				String.class, listId);
	}

	private ResultActions postTitle(long listId, String title) throws Exception {
		return postCard(listId, "{\"title\": \"" + title + "\"}");
	}

	private ResultActions postCard(long listId, String json) throws Exception {
		return mvc
			.perform(post("/api/lists/" + listId + "/cards").contentType(MediaType.APPLICATION_JSON).content(json));
	}

}
