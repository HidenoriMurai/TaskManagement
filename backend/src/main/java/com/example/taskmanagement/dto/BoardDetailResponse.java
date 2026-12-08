package com.example.taskmanagement.dto;

import java.util.List;

/** ボード 1 件と、その中のリスト。タスクは含めない。 */
public record BoardDetailResponse(Long id, String name, List<ListResponse> lists) {
}
