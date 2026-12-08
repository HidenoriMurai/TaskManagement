package com.example.taskmanagement.dto;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;

import tools.jackson.core.JsonParser;
import tools.jackson.core.JsonToken;
import tools.jackson.databind.DeserializationContext;
import tools.jackson.databind.ValueDeserializer;

/**
 * 日付を「2026-12-31」の形の文字だけから読み取る。<br>
 * 標準の読み取りは、数値、配列、時刻の付いた文字も受け付けるため。
 */
class IsoDateDeserializer extends ValueDeserializer<LocalDate> {

	@Override
	public LocalDate deserialize(JsonParser parser, DeserializationContext context) {
		if (parser.hasToken(JsonToken.VALUE_STRING)) {
			try {
				return LocalDate.parse(parser.getString());
			}
			catch (DateTimeParseException exception) {
				// 下で、まとめて 400 にする
			}
		}
		return context.reportInputMismatch(LocalDate.class, "日付は「年-月-日」の形で指定します");
	}

}
