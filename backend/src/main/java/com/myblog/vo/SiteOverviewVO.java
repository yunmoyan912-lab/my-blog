package com.myblog.vo;

import com.myblog.entity.BlogNotice;

import java.util.List;
import java.util.Map;

public record SiteOverviewVO(
        Map<String, String> settings,
        long articleCount,
        long categoryCount,
        long tagCount,
        long totalViews,
        long totalLikes,
        List<BlogNotice> notices
) {
}
