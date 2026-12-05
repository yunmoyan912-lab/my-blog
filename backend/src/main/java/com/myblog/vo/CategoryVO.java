package com.myblog.vo;

import java.time.LocalDateTime;

public record CategoryVO(
        Long id,
        String name,
        String slug,
        String description,
        Integer sortOrder,
        long articleCount,
        LocalDateTime createdAt
) {
}
