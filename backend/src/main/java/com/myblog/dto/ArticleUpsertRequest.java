package com.myblog.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.List;

public record ArticleUpsertRequest(
        @NotBlank(message = "文章标题不能为空")
        @Size(max = 200, message = "标题不能超过 200 字")
        String title,

        @Size(max = 200, message = "Slug 不能超过 200 字符")
        String slug,

        Long categoryId,

        @Size(max = 500, message = "摘要不能超过 500 字")
        String summary,

        @NotBlank(message = "文章正文不能为空")
        String contentMd,

        @Size(max = 512, message = "封面链接过长")
        String coverUrl,

        @Pattern(regexp = "DRAFT|PUBLISHED", message = "文章状态仅支持 DRAFT 或 PUBLISHED")
        String status,

        Boolean isPinned,

        List<Long> tagIds
) {
}
