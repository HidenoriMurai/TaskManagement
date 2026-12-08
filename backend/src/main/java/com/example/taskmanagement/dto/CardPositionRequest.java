package com.example.taskmanagement.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

/** タスクを移動するときに受け取る形。position は、移動先のリストで上から何番目か (0 始まり)。 */
public record CardPositionRequest(@NotNull Long listId, @NotNull @Min(0) Integer position) {
}
