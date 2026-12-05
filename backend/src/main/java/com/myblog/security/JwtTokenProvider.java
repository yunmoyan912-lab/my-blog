package com.myblog.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import java.util.UUID;

/**
 * JWT 双 Token 签发与解析器（基于 JJWT 0.12 + HS256 对称签名）。
 *
 * <ul>
 *   <li><b>Access Token</b>（默认 15 分钟）：携带 uid/username/nickname/role/jti，日常接口无状态验签；</li>
 *   <li><b>Refresh Token</b>（默认 7 天）：仅用于 {@code /api/v1/auth/refresh} 换取新双 Token，并在云端 Redis 登记白名单支持强退。</li>
 * </ul>
 */
@Component
public class JwtTokenProvider {

    public static final String TYPE_ACCESS = "access";
    public static final String TYPE_REFRESH = "refresh";

    private final SecretKey secretKey;
    private final long accessExpireSeconds;
    private final long refreshExpireSeconds;

    public JwtTokenProvider(
            @Value("${app.jwt.secret}") String secret,
            @Value("${app.jwt.access-expire-seconds:900}") long accessExpireSeconds,
            @Value("${app.jwt.refresh-expire-seconds:604800}") long refreshExpireSeconds
    ) {
        if (secret == null || secret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalStateException("JWT_SECRET 长度必须至少 32 字节");
        }
        this.secretKey = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        this.accessExpireSeconds = accessExpireSeconds;
        this.refreshExpireSeconds = refreshExpireSeconds;
    }

    public record TokenBundle(String token, String jti, long expiresInSeconds) {
    }

    public TokenBundle generateAccessToken(LoginUser user) {
        return buildToken(user, TYPE_ACCESS, accessExpireSeconds);
    }

    public TokenBundle generateRefreshToken(LoginUser user) {
        return buildToken(user, TYPE_REFRESH, refreshExpireSeconds);
    }

    private TokenBundle buildToken(LoginUser user, String type, long ttlSeconds) {
        String jti = UUID.randomUUID().toString().replace("-", "");
        Instant now = Instant.now();
        Instant exp = now.plusSeconds(ttlSeconds);

        String token = Jwts.builder()
                .id(jti)
                .subject(user.username())
                .claim("uid", user.id())
                .claim("nickname", user.nickname())
                .claim("role", user.role())
                .claim("type", type)
                .issuedAt(Date.from(now))
                .expiration(Date.from(exp))
                .signWith(secretKey)
                .compact();

        return new TokenBundle(token, jti, ttlSeconds);
    }

    public Claims parseClaims(String token) {
        return Jwts.parser()
                .verifyWith(secretKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    public LoginUser extractLoginUser(Claims claims) {
        Long uid = claims.get("uid", Number.class).longValue();
        String username = claims.getSubject();
        String nickname = claims.get("nickname", String.class);
        String role = claims.get("role", String.class);
        return new LoginUser(uid, username, nickname, role);
    }

    public long remainingSeconds(Claims claims) {
        Date exp = claims.getExpiration();
        if (exp == null) return 0L;
        long diff = (exp.getTime() - System.currentTimeMillis()) / 1000L;
        return Math.max(0L, diff);
    }
}
