package com.example.taskmanagement.controller;

import java.util.List;

import com.example.taskmanagement.dto.CardPositionRequest;
import com.example.taskmanagement.dto.CardRequest;
import com.example.taskmanagement.dto.CardResponse;
import com.example.taskmanagement.service.CardService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** タスクの API。仕様は docs/api.md にある。 */
@RestController
@RequestMapping("/api")
public class CardController {

	private final CardService cardService;

	public CardController(CardService cardService) {
		this.cardService = cardService;
	}

	@GetMapping("/lists/{listId}/cards")
	public List<CardResponse> findByList(@PathVariable Long listId) {
		return cardService.findByList(listId);
	}

	@GetMapping("/cards/{cardId}")
	public CardResponse findById(@PathVariable Long cardId) {
		return cardService.findById(cardId);
	}

	@PostMapping("/lists/{listId}/cards")
	@ResponseStatus(HttpStatus.CREATED)
	public CardResponse create(@PathVariable Long listId, @Valid @RequestBody CardRequest request) {
		return cardService.create(listId, request);
	}

	/** タスクの内容を置き換える。送らなかった項目は「なし」になる。 */
	@PutMapping("/cards/{cardId}")
	public CardResponse update(@PathVariable Long cardId, @Valid @RequestBody CardRequest request) {
		return cardService.update(cardId, request);
	}

	@DeleteMapping("/cards/{cardId}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void delete(@PathVariable Long cardId) {
		cardService.delete(cardId);
	}

	/** リスト内の順番を変える。別のリストへの移動もできる。 */
	@PutMapping("/cards/{cardId}/position")
	public CardResponse move(@PathVariable Long cardId, @Valid @RequestBody CardPositionRequest request) {
		return cardService.move(cardId, request.listId(), request.position());
	}

}
