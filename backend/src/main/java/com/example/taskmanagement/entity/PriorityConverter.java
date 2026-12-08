package com.example.taskmanagement.entity;

import java.util.Locale;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

/** Java の HIGH と、DB の 'high' を相互に変換する。 */
@Converter(autoApply = true)
public class PriorityConverter implements AttributeConverter<Priority, String> {

	@Override
	public String convertToDatabaseColumn(Priority priority) {
		return priority == null ? null : priority.name().toLowerCase(Locale.ROOT);
	}

	@Override
	public Priority convertToEntityAttribute(String value) {
		return value == null ? null : Priority.valueOf(value.toUpperCase(Locale.ROOT));
	}

}
