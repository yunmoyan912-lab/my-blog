package com.myblog.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.myblog.cache.SafeRedisService;
import com.myblog.common.BizException;
import com.myblog.common.RedisKeys;
import com.myblog.dto.LoginRequest;
import com.myblog.dto.RefreshTokenRequest;
import com.myblog.entity.BlogUser;
import com.myblog.mapper.BlogUserMapper;
import com.myblog.security.JwtTokenProvider;
import com.myblog.security.LoginUser;
import com.myblog.vo.AuthTokenVO;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.Duration;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final BlogUserMapper userMapper;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;
    private final SafeRedisService redisService;

    public AuthTokenVO login(LoginRequest request, String clientIp) {
        if (!redisService.allowRequest("login", clientIp, 10, Duration.ofMinutes(1))) {
            throw BizException.tooManyRequests("登录尝试过于频繁，请 1 分钟后再试");
        }

        BlogUser user = userMapper.selectOne(new LambdaQueryWrapper<BlogUser>()
                .eq(BlogUser::getUsername, request.username().trim()));
        if (user == null || !passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw BizException.unauthorized("用户名或密码错误");
        }
        if (user.getStatus() == null || user.getStatus() != 1) {
            throw BizException.forbidden("该账号已被禁用");
        }

        return issueTokenPair(user);
    }

    public AuthTokenVO refresh(RefreshTokenRequest request) {
        Claims claims;
        try {
            claims = jwtTokenProvider.parseClaims(request.refreshToken().trim());
        } catch (JwtException | IllegalArgumentException ex) {
            throw BizException.unauthorized("刷新令牌无效或已过期，请重新登录");
        }

        if (!JwtTokenProvider.TYPE_REFRESH.equals(claims.get("type", String.class))) {
            throw BizException.unauthorized("令牌类型错误");
        }
        String jti = claims.getId();
        String refreshKey = RedisKeys.AUTH_REFRESH_PREFIX + jti;
        // 若云端 Redis 可用，强制校验 Refresh Token 是否在白名单内（实现真正的登出与轮换失效）
        if (redisService.isAvailable() && !redisService.exists(refreshKey)) {
            throw BizException.unauthorized("登录会话已注销或过期，请重新登录");
        }

        Long uid = claims.get("uid", Number.class).longValue();
        BlogUser user = userMapper.selectById(uid);
        if (user == null || user.getStatus() == null || user.getStatus() != 1) {
            redisService.delete(refreshKey);
            throw BizException.unauthorized("账号不可用，请重新登录");
        }

        // Refresh Token Rotation：旧刷新令牌立即作废，签发全新双令牌
        redisService.delete(refreshKey);
        return issueTokenPair(user);
    }

    public void logout(String authorizationHeader, String refreshToken) {
        if (authorizationHeader != null && authorizationHeader.startsWith("Bearer ")) {
            String accessToken = authorizationHeader.substring(7).trim();
            try {
                Claims claims = jwtTokenProvider.parseClaims(accessToken);
                long remain = jwtTokenProvider.remainingSeconds(claims);
                if (remain > 0 && claims.getId() != null) {
                    redisService.set(RedisKeys.AUTH_BLACKLIST_PREFIX + claims.getId(), "1", Duration.ofSeconds(remain));
                }
            } catch (JwtException | IllegalArgumentException ignored) {
            }
        }
        if (refreshToken != null && !refreshToken.isBlank()) {
            try {
                Claims claims = jwtTokenProvider.parseClaims(refreshToken.trim());
                if (claims.getId() != null) {
                    redisService.delete(RedisKeys.AUTH_REFRESH_PREFIX + claims.getId());
                }
            } catch (JwtException | IllegalArgumentException ignored) {
            }
        }
    }

    private AuthTokenVO issueTokenPair(BlogUser user) {
        LoginUser loginUser = new LoginUser(user.getId(), user.getUsername(), user.getNickname(), user.getRole());
        var access = jwtTokenProvider.generateAccessToken(loginUser);
        var refresh = jwtTokenProvider.generateRefreshToken(loginUser);

        redisService.set(
                RedisKeys.AUTH_REFRESH_PREFIX + refresh.jti(),
                String.valueOf(user.getId()),
                Duration.ofSeconds(refresh.expiresInSeconds())
        );

        return new AuthTokenVO(access.token(), refresh.token(), access.expiresInSeconds(), loginUser);
    }
}
