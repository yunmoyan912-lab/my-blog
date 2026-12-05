package com.myblog.vo;

import java.util.List;

public record DashboardVO(
        long publishedArticles,
        long draftArticles,
        long trashArticles,
        long totalViews,
        long totalLikes,
        long categoryCount,
        long tagCount,
        long commentCount,
        long messageCount,
        String redisStatus,
        List<ArticleSummaryVO> recentArticles,
        List<CommentVO> recentComments
) {
}
