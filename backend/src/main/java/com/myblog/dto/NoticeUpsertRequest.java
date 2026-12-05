package com.myblog.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record NoticeUpsertRequest(
        @NotBlank(message = "公告标题不能为空")
        @Size(max = 128, message = "标题不能超过 128 字")
        String title,

        @NotBlank(message = "公告内容不能为空")
        @Size(max = 2000, message = "公告内容不能超过 2000 字")
        String content,

        Boolean isActive,
        Integer sortOrder
) {
}
