package com.myblog.dto;

import jakarta.validation.constraints.NotBlank;

public record StatusUpdateRequest(
        @NotBlank(message = "status 不能为空")
        String status
) {
}
