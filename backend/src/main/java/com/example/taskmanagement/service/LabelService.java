package com.example.taskmanagement.service;

import java.util.List;

import com.example.taskmanagement.dto.LabelResponse;
import com.example.taskmanagement.repository.LabelRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** ラベルの読み取り。ラベルは 6 色で固定なので、登録はしない。 */
@Service
@Transactional(readOnly = true)
public class LabelService {

	private final LabelRepository labels;

	public LabelService(LabelRepository labels) {
		this.labels = labels;
	}

	public List<LabelResponse> findAll() {
		return labels.findAllByOrderByIdAsc().stream()
			.map(LabelResponse::from)
			.toList();
	}

}
