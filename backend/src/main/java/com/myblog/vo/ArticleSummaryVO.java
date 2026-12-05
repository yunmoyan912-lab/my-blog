package com.myblog.vo;

import java.time.LocalDateTime;
import java.util.List;

/**
 * 文章轻量摘要 VO（不含大文本 contentMd，用于列表页、归档页、后台列表、上下篇导航）。
 */
public record ArticleSummaryVO(
        Long id,
        String title,
        String slug,
        String summary,
        String coverUrl,
        String status,
        boolean isPinned,
        long viewsCount,
        long likesCount,
        int wordCount,
        Long categoryId,
        String categoryName,
        String categorySlug,
        List<TagVO> tags,
        LocalDateTime publishedAt,
        LocalDateTime createdAt,
        LocalDateTime updatedAt,
        LocalDateTime deletedAt
) {
}
