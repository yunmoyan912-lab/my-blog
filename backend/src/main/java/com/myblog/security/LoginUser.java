package com.myblog.security;

/**
 * 当前已认证用户的轻量身份快照（存入 Spring Security 的 SecurityContextHolder）。
 */
public record LoginUser(
        Long id,
        String username,
        String nickname,
        String role
) {
}
