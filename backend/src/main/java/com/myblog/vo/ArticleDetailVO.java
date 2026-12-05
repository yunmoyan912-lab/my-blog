package com.myblog.vo;

import java.time.LocalDateTime;
import java.util.List;

public record ArticleDetailVO(
        Long id,
        String title,
        String slug,
        String summary,
        String contentMd,
        String coverUrl,
        String status,
        boolean isPinned,
        long viewsCount,
        long likesCount,
        boolean liked,
        int wordCount,
        Long categoryId,
        String categoryName,
        String categorySlug,
        List<TagVO> tags,
        LocalDateTime publishedAt,
        LocalDateTime createdAt,
        LocalDateTime updatedAt,
        ArticleNavVO prevArticle,
        ArticleNavVO nextArticle
) {
    public record ArticleNavVO(Long id, String title, String slug) {
    }
}
