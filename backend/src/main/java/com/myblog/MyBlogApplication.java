package com.myblog;

import org.mybatis.spring.annotation.MapperScan;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * my-blog 2.0 后端启动入口。
 *
 * <ul>
 *   <li>{@code @MapperScan}: 扫描 MyBatis-Plus Mapper 接口</li>
 *   <li>{@code @EnableScheduling}: 开启定时任务，用于将华为云 Redis (db 2) 中的浏览/点赞增量批量回写 MySQL</li>
 * </ul>
 */
@SpringBootApplication
@MapperScan("com.myblog.mapper")
@EnableScheduling
public class MyBlogApplication {

    public static void main(String[] args) {
        SpringApplication.run(MyBlogApplication.class, args);
    }
}
