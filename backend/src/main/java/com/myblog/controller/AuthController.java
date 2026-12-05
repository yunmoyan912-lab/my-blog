package com.myblog.controller;

import com.myblog.common.ApiResponse;
import com.myblog.common.IpUtils;
import com.myblog.dto.LoginRequest;
import com.myblog.dto.RefreshTokenRequest;
import com.myblog.security.LoginUser;
import com.myblog.service.AuthService;
import com.myblog.vo.AuthTokenVO;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @PostMapping("/login")
    public ApiResponse<AuthTokenVO> login(@Valid @RequestBody LoginRequest request, HttpServletRequest httpRequest) {
        return ApiResponse.ok(authService.login(request, IpUtils.getClientIp(httpRequest)));
    }

    @PostMapping("/refresh")
    public ApiResponse<AuthTokenVO> refresh(@Valid @RequestBody RefreshTokenRequest request) {
        return ApiResponse.ok(authService.refresh(request));
    }

    @PostMapping("/logout")
    public ApiResponse<Void> logout(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestBody(required = false) Map<String, String> body
    ) {
        String refreshToken = body == null ? null : body.get("refreshToken");
        authService.logout(authHeader, refreshToken);
        return ApiResponse.ok();
    }

    @GetMapping("/me")
    public ApiResponse<LoginUser> me(@AuthenticationPrincipal LoginUser user) {
        return ApiResponse.ok(user);
    }
}
