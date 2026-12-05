package com.myblog.common;

import java.util.Locale;
import java.util.UUID;

/**
 * URL Slug 生成与规范化工具。
 */
public final class SlugUtils {

    private SlugUtils() {
    }

    public static String normalizeOrGenerate(String rawSlug, String fallbackTitle) {
        String candidate = (rawSlug != null && !rawSlug.isBlank()) ? rawSlug : fallbackTitle;
        if (candidate == null || candidate.isBlank()) {
            return "post-" + UUID.randomUUID().toString().substring(0, 8);
        }
        String cleaned = candidate.trim()
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9\\u4e00-\\u9fa5]+", "-")
                .replaceAll("^-+|-+$", "");
        if (cleaned.isBlank()) {
            return "post-" + UUID.randomUUID().toString().substring(0, 8);
        }
        return cleaned.length() > 160 ? cleaned.substring(0, 160) : cleaned;
    }
}
