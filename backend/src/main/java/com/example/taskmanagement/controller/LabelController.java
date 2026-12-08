package com.example.taskmanagement.controller;

import java.util.List;

import com.example.taskmanagement.dto.LabelResponse;
import com.example.taskmanagement.service.LabelService;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** ラベルの API。仕様は docs/api.md にある。 */
@RestController
@RequestMapping("/api/labels")
public class LabelController {

	private final LabelService labelService;

	public LabelController(LabelService labelService) {
		this.labelService = labelService;
	}

	@GetMapping
	public List<LabelResponse> findAll() {
		return labelService.findAll();
	}

}
