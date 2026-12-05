package com.myblog.vo;

import com.myblog.security.LoginUser;

public record AuthTokenVO(
        String accessToken,
        String refreshToken,
        long expiresIn,
        LoginUser user
) {
}
