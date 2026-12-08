package com.example.taskmanagement.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

/** リストを移動するときに受け取る形。position は、左から何番目か (0 始まり)。 */
public record ListPositionRequest(@NotNull @Min(0) Integer position) {
}
