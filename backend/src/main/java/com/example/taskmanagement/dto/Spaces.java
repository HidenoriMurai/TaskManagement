package com.example.taskmanagement.dto;

/**
 * 空白の扱い (N-04)。画面の trim() と同じ範囲を空白とみなす。<br>
 * Java の strip() と isBlank() は、改行しない空白 (U+00A0 など) を空白とみなさない。
 */
final class Spaces {

	private Spaces() {
	}

	/** 前後の空白を取り除く。 */
	static String strip(String text) {
		int start = 0;
		int end = text.length();
		while (start < end && isSpace(text.charAt(start))) {
			start++;
		}
		while (end > start && isSpace(text.charAt(end - 1))) {
			end--;
		}
		return text.substring(start, end);
	}

	private static boolean isSpace(char c) {
		// U+FEFF は、文字の並び順を示す見えない文字
		return Character.isWhitespace(c) || Character.isSpaceChar(c) || c == '﻿';
	}

}
