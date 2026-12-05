package com.myblog.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record TagUpsertRequest(
        @NotBlank(message = "标签名称不能为空")
        @Size(max = 64, message = "标签名称不能超过 64 字")
        String name,

        @Size(max = 64, message = "Slug 不能超过 64 字符")
        String slug,

        @Size(max = 32, message = "颜色格式不合法")
        String color
) {
}
