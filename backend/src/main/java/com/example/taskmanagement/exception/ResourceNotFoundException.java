package com.example.taskmanagement.exception;

/** 指定されたものが見つからない。API では 404 になる。 */
public class ResourceNotFoundException extends RuntimeException {

	private static final long serialVersionUID = 1L;

	public ResourceNotFoundException(String message) {
		super(message);
	}

}
