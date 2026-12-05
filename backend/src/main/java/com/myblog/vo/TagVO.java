package com.myblog.vo;

import java.time.LocalDateTime;

public record TagVO(
        Long id,
        String name,
        String slug,
        String color,
        long articleCount,
        LocalDateTime createdAt
) {
}
