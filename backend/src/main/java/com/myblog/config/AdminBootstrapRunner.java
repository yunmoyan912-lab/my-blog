package com.myblog.config;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.myblog.entity.BlogUser;
import com.myblog.mapper.BlogUserMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * 首次启动自动确保默认管理员账号存在（使用 BCrypt 安全哈希，不在 SQL 里硬编码弱密码）。
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class AdminBootstrapRunner implements ApplicationRunner {

    private final BlogUserMapper userMapper;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.bootstrap.default-admin-username:admin}")
    private String defaultUsername;

    @Value("${app.bootstrap.default-admin-password:Admin@123456}")
    private String defaultPassword;

    @Override
    public void run(ApplicationArguments args) {
        Long count = userMapper.selectCount(new LambdaQueryWrapper<BlogUser>().eq(BlogUser::getRole, "ADMIN"));
        if (count != null && count > 0) {
            return;
        }
        BlogUser admin = new BlogUser();
        admin.setUsername(defaultUsername);
        admin.setPasswordHash(passwordEncoder.encode(defaultPassword));
        admin.setNickname("yunmo");
        admin.setEmail("admin@myblog.dev");
        admin.setBio("Full-Stack Developer & Blogger");
        admin.setRole("ADMIN");
        admin.setStatus(1);
        userMapper.insert(admin);
        log.info("已初始化默认管理员账号: username={}", defaultUsername);
    }
}
