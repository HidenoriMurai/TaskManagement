package com.example.taskmanagement.exception;

/** 送られた内容が正しくない。入力チェック (@Valid) では分からない誤りに使う。API では 400 になる。 */
public class InvalidRequestException extends RuntimeException {

	private static final long serialVersionUID = 1L;

	public InvalidRequestException(String message) {
		super(message);
	}

}
