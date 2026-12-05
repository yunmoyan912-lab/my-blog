package com.myblog.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CategoryUpsertRequest(
        @NotBlank(message = "分类名称不能为空")
        @Size(max = 64, message = "分类名称不能超过 64 字")
        String name,

        @Size(max = 64, message = "Slug 不能超过 64 字符")
        String slug,

        @Size(max = 255, message = "分类描述不能超过 255 字")
        String description,

        Integer sortOrder
) {
}
