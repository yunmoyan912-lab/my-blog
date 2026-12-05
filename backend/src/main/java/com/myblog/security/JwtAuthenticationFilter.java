package com.myblog.security;

import com.myblog.cache.SafeRedisService;
import com.myblog.common.RedisKeys;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

/**
 * Spring Security 6 自定义 JWT 认证过滤器（每个请求只执行一次：OncePerRequestFilter）。
 *
 * <p>执行流程（面试高频考点）：</p>
 * <ol>
 *   <li>从请求头提取 {@code Authorization: Bearer <token>}，没有则直接放行给后续规则判定；</li>
 *   <li>用 {@link JwtTokenProvider} 验证签名、过期时间，并确认是 {@code access} 令牌（禁止拿 refresh 令牌调业务接口）；</li>
 *   <li>查询华为云 Redis (db 2) 黑名单，若该 {@code jti} 已被主动登出吊销则拒绝认证；</li>
 *   <li>认证通过后把 {@link LoginUser} 与 {@code ROLE_ADMIN/ROLE_USER} 写入 {@link SecurityContextHolder}，
 *       供后续 {@code AuthorizationFilter} 做路径权限校验。</li>
 * </ol>
 */
@Component
@RequiredArgsConstructor
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtTokenProvider jwtTokenProvider;
    private final SafeRedisService safeRedisService;

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        String header = request.getHeader("Authorization");
        if (header != null && header.startsWith("Bearer ")) {
            String token = header.substring(7).trim();
            if (!token.isEmpty()) {
                try {
                    Claims claims = jwtTokenProvider.parseClaims(token);
                    String type = claims.get("type", String.class);
                    String jti = claims.getId();

                    // 仅接受 access 类型且不在 Redis 登出黑名单中的令牌
                    if (JwtTokenProvider.TYPE_ACCESS.equals(type)
                            && jti != null
                            && !safeRedisService.exists(RedisKeys.AUTH_BLACKLIST_PREFIX + jti)) {
                        LoginUser user = jwtTokenProvider.extractLoginUser(claims);
                        var authorities = List.of(new SimpleGrantedAuthority("ROLE_" + user.role()));
                        var authentication = new UsernamePasswordAuthenticationToken(user, null, authorities);
                        SecurityContextHolder.getContext().setAuthentication(authentication);
                    }
                } catch (JwtException | IllegalArgumentException ignored) {
                    // 令牌无效或过期时不写入认证信息，由 Security 的 AuthenticationEntryPoint 统一返回 401 JSON
                    SecurityContextHolder.clearContext();
                }
            }
        }
        filterChain.doFilter(request, response);
    }
}
