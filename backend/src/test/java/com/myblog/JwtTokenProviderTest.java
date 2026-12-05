package com.myblog;

import com.myblog.security.JwtTokenProvider;
import com.myblog.security.LoginUser;
import io.jsonwebtoken.Claims;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class JwtTokenProviderTest {

    @Test
    void shouldGenerateAndParseAccessAndRefreshTokens() {
        JwtTokenProvider provider = new JwtTokenProvider(
                "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef",
                900,
                604800
        );
        LoginUser user = new LoginUser(1L, "admin", "Huang", "ADMIN");

        var access = provider.generateAccessToken(user);
        Claims accessClaims = provider.parseClaims(access.token());
        assertEquals(JwtTokenProvider.TYPE_ACCESS, accessClaims.get("type", String.class));
        assertEquals("admin", accessClaims.getSubject());
        assertEquals(user, provider.extractLoginUser(accessClaims));

        var refresh = provider.generateRefreshToken(user);
        Claims refreshClaims = provider.parseClaims(refresh.token());
        assertEquals(JwtTokenProvider.TYPE_REFRESH, refreshClaims.get("type", String.class));
        assertNotEquals(access.jti(), refresh.jti());
    }
}
