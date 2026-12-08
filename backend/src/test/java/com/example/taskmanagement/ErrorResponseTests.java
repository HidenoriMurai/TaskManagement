package com.example.taskmanagement;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.jdbc.Sql;
import org.springframework.test.web.servlet.MockMvc;

/** エラーで返る形 (ProblemDetail) のテスト。仕様は docs/api.md にある。 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Sql("/sample-data.sql")
class ErrorResponseTests {

	@Autowired
	MockMvc mvc;

	@ParameterizedTest
	@CsvSource({ "/api/boards/999, ボードがありません", "/api/lists/999/cards, リストがありません", "/api/cards/999, タスクがありません" })
	void notFoundIsReturnedAsProblemDetail(String path, String detail) throws Exception {
		mvc.perform(get(path))
			.andExpect(status().isNotFound())
			.andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON))
			.andExpect(jsonPath("$.status").value(404))
			.andExpect(jsonPath("$.title").value("Not Found"))
			.andExpect(jsonPath("$.detail").value(detail));
	}

	@Test
	void unknownLabelIsReturnedAsProblemDetail() throws Exception {
		mvc.perform(post("/api/lists/1/cards").contentType(MediaType.APPLICATION_JSON).content("""
				{"title": "荷造りをする", "labelIds": [999]}
				"""))
			.andExpect(status().isBadRequest())
			.andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON))
			.andExpect(jsonPath("$.detail").value("ラベルがありません"));
	}

	@Test
	void unknownMoveTargetIsReturnedAsProblemDetail() throws Exception {
		mvc.perform(put("/api/cards/1/position").contentType(MediaType.APPLICATION_JSON).content("""
				{"listId": 999, "position": 0}
				"""))
			.andExpect(status().isBadRequest())
			.andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON))
			.andExpect(jsonPath("$.detail").value("移動先のリストがありません"));
	}

	/** 入力チェック、読めない JSON、数字でない番号も、同じ形で返す。 */
	@ParameterizedTest
	@CsvSource(delimiter = '|', value = { "/api/boards | {\"name\": \"\"}", "/api/boards | {",
			"/api/boards/abc/lists | {\"name\": \"未着手\"}" })
	void badRequestIsReturnedAsProblemDetail(String path, String json) throws Exception {
		mvc.perform(post(path).contentType(MediaType.APPLICATION_JSON).content(json))
			.andExpect(status().isBadRequest())
			.andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON))
			.andExpect(jsonPath("$.status").value(400));
	}

}
