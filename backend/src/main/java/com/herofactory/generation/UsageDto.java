package com.herofactory.generation;

/** 오늘 생성 사용량. limit이 -1이면 제한 없음(관리자). */
public record UsageDto(int used, int limit, int remaining, boolean unlimited) {}
