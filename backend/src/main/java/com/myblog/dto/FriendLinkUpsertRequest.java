package com.myblog.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record FriendLinkUpsertRequest(
        @NotBlank(message = "站点名称不能为空")
        @Size(max = 64, message = "站点名称不能超过 64 字")
        String name,

        @NotBlank(message = "站点链接不能为空")
        @Size(max = 255, message = "站点链接不能超过 255 字符")
        String url,

        @Size(max = 512, message = "头像链接过长")
        String avatar,

        @Size(max = 255, message = "站点简介不能超过 255 字")
        String description,

        Integer sortOrder,
        Integer status
) {
}
