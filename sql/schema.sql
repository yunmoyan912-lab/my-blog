-- ============================================================
-- my-blog 全新规范化数据库表结构 (MySQL 8.0, utf8mb4)
-- 所属数据库：my_blog（建议为应用分配仅限 my_blog.* 的最小权限账号）
-- ============================================================

CREATE DATABASE IF NOT EXISTS `my_blog`
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `my_blog`;

-- 1. 用户表（支持角色与启用状态校验）
CREATE TABLE IF NOT EXISTS `blog_user` (
  `id`            BIGINT       NOT NULL AUTO_INCREMENT,
  `username`      VARCHAR(64)  NOT NULL COMMENT '登录用户名（唯一）',
  `password_hash` VARCHAR(128) NOT NULL COMMENT 'BCrypt 密码哈希',
  `nickname`      VARCHAR(64)  NOT NULL COMMENT '展示昵称',
  `avatar`        VARCHAR(512) DEFAULT NULL COMMENT '头像 URL',
  `email`         VARCHAR(128) DEFAULT NULL COMMENT '邮箱',
  `bio`           VARCHAR(255) DEFAULT NULL COMMENT '个人简介',
  `role`          VARCHAR(32)  NOT NULL DEFAULT 'ADMIN' COMMENT '角色: ADMIN / USER',
  `status`        TINYINT      NOT NULL DEFAULT 1 COMMENT '状态: 1 正常, 0 禁用',
  `created_at`    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_blog_user_username` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='用户表';

-- 2. 分类表
CREATE TABLE IF NOT EXISTS `blog_category` (
  `id`          BIGINT       NOT NULL AUTO_INCREMENT,
  `name`        VARCHAR(64)  NOT NULL COMMENT '分类名称',
  `slug`        VARCHAR(64)  NOT NULL COMMENT 'URL 别名',
  `description` VARCHAR(255) DEFAULT NULL COMMENT '分类简介',
  `sort_order`  INT          NOT NULL DEFAULT 0 COMMENT '排序权重（越小越靠前）',
  `created_at`  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_blog_category_name` (`name`),
  UNIQUE KEY `uk_blog_category_slug` (`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='文章分类表';

-- 3. 标签表
CREATE TABLE IF NOT EXISTS `blog_tag` (
  `id`         BIGINT      NOT NULL AUTO_INCREMENT,
  `name`       VARCHAR(64) NOT NULL COMMENT '标签名称',
  `slug`       VARCHAR(64) NOT NULL COMMENT 'URL 别名',
  `color`      VARCHAR(32) DEFAULT '#6366F1' COMMENT '标签展示色',
  `created_at` DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_blog_tag_name` (`name`),
  UNIQUE KEY `uk_blog_tag_slug` (`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='文章标签表';

-- 4. 文章表（显式 status=DRAFT/PUBLISHED/TRASH 彻底解决 @TableLogic 回收站冲突问题）
CREATE TABLE IF NOT EXISTS `blog_article` (
  `id`           BIGINT       NOT NULL AUTO_INCREMENT,
  `author_id`    BIGINT       NOT NULL COMMENT '作者 ID',
  `category_id`  BIGINT       DEFAULT NULL COMMENT '分类 ID',
  `title`        VARCHAR(200) NOT NULL COMMENT '文章标题',
  `slug`         VARCHAR(200) NOT NULL COMMENT '永久链接 slug（唯一）',
  `summary`      VARCHAR(500) DEFAULT NULL COMMENT '文章摘要',
  `content_md`   LONGTEXT     NOT NULL COMMENT 'Markdown 正文',
  `cover_url`    VARCHAR(512) DEFAULT NULL COMMENT '封面图 URL',
  `status`       VARCHAR(16)  NOT NULL DEFAULT 'DRAFT' COMMENT '状态: DRAFT / PUBLISHED / TRASH',
  `is_pinned`    TINYINT(1)   NOT NULL DEFAULT 0 COMMENT '是否置顶: 1 是, 0 否',
  `views_count`  BIGINT       NOT NULL DEFAULT 0 COMMENT '累计浏览量（Redis 定时回写同步）',
  `likes_count`  BIGINT       NOT NULL DEFAULT 0 COMMENT '累计点赞数（Redis 定时回写同步）',
  `word_count`   INT          NOT NULL DEFAULT 0 COMMENT '正文字数统计',
  `published_at` DATETIME     DEFAULT NULL COMMENT '首次发布时间',
  `deleted_at`   DATETIME     DEFAULT NULL COMMENT '移入回收站时间',
  `created_at`   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_blog_article_slug` (`slug`),
  KEY `idx_blog_article_status_pin_pub` (`status`, `is_pinned`, `published_at`),
  KEY `idx_blog_article_category` (`category_id`),
  KEY `idx_blog_article_author` (`author_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='文章表';

-- 5. 文章-标签多对多关联表
CREATE TABLE IF NOT EXISTS `blog_article_tag` (
  `article_id` BIGINT NOT NULL,
  `tag_id`     BIGINT NOT NULL,
  PRIMARY KEY (`article_id`, `tag_id`),
  KEY `idx_blog_article_tag_tag` (`tag_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='文章标签关联表';

-- 6. 评论表（支持游客昵称评论 + 完整二级回复树 + 审核与删除状态）
CREATE TABLE IF NOT EXISTS `blog_comment` (
  `id`          BIGINT       NOT NULL AUTO_INCREMENT,
  `article_id`  BIGINT       NOT NULL COMMENT '文章 ID',
  `parent_id`   BIGINT       DEFAULT NULL COMMENT '所属一级评论 ID（为空代表一级评论）',
  `reply_to_id` BIGINT       DEFAULT NULL COMMENT '被回复的评论 ID',
  `reply_to_nickname` VARCHAR(64) DEFAULT NULL COMMENT '被回复人昵称冗余快照',
  `nickname`    VARCHAR(64)  NOT NULL COMMENT '评论者昵称',
  `email`       VARCHAR(128) DEFAULT NULL COMMENT '评论者邮箱（仅后台可见）',
  `avatar`      VARCHAR(512) DEFAULT NULL COMMENT '头像 URL',
  `content`     TEXT         NOT NULL COMMENT '评论正文',
  `ip_address`  VARCHAR(64)  DEFAULT NULL COMMENT '来源 IP',
  `likes_count` BIGINT       NOT NULL DEFAULT 0 COMMENT '点赞数',
  `status`      VARCHAR(16)  NOT NULL DEFAULT 'APPROVED' COMMENT '状态: APPROVED / PENDING / DELETED',
  `created_at`  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_blog_comment_article_status` (`article_id`, `status`, `parent_id`, `created_at`),
  KEY `idx_blog_comment_parent` (`parent_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='文章评论表';

-- 7. 留言板表
CREATE TABLE IF NOT EXISTS `blog_message` (
  `id`         BIGINT       NOT NULL AUTO_INCREMENT,
  `nickname`   VARCHAR(64)  NOT NULL COMMENT '留言者昵称',
  `email`      VARCHAR(128) DEFAULT NULL COMMENT '邮箱',
  `avatar`     VARCHAR(512) DEFAULT NULL COMMENT '头像 URL',
  `content`    TEXT         NOT NULL COMMENT '留言内容',
  `ip_address` VARCHAR(64)  DEFAULT NULL COMMENT '来源 IP',
  `status`     VARCHAR(16)  NOT NULL DEFAULT 'APPROVED' COMMENT '状态: APPROVED / HIDDEN',
  `created_at` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_blog_message_status_created` (`status`, `created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='留言板表';

-- 8. 友链表
CREATE TABLE IF NOT EXISTS `blog_friend_link` (
  `id`          BIGINT       NOT NULL AUTO_INCREMENT,
  `name`        VARCHAR(64)  NOT NULL COMMENT '站点名称',
  `url`         VARCHAR(255) NOT NULL COMMENT '站点地址',
  `avatar`      VARCHAR(512) DEFAULT NULL COMMENT '站点图标 URL',
  `description` VARCHAR(255) DEFAULT NULL COMMENT '站点简介',
  `sort_order`  INT          NOT NULL DEFAULT 0 COMMENT '排序',
  `status`      TINYINT      NOT NULL DEFAULT 1 COMMENT '1 展示, 0 隐藏',
  `created_at`  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='友情链接表';

-- 9. 公告表
CREATE TABLE IF NOT EXISTS `blog_notice` (
  `id`         BIGINT       NOT NULL AUTO_INCREMENT,
  `title`      VARCHAR(128) NOT NULL COMMENT '公告标题',
  `content`    TEXT         NOT NULL COMMENT '公告正文',
  `is_active`  TINYINT(1)   NOT NULL DEFAULT 1 COMMENT '是否展示: 1 是, 0 否',
  `sort_order` INT          NOT NULL DEFAULT 0 COMMENT '排序',
  `created_at` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='站点公告表';

-- 10. 站点与「关于我」持久化配置表（MySQL 为权威源，Redis 仅做读缓存）
CREATE TABLE IF NOT EXISTS `blog_site_setting` (
  `setting_key`   VARCHAR(64) NOT NULL COMMENT '配置键',
  `setting_value` LONGTEXT    NOT NULL COMMENT '配置值',
  `updated_at`    DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`setting_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='站点配置表';

-- ============================================================
-- 初始种子数据（幂等写入，可重复执行）
-- 注：默认管理员 admin 由后端 AdminBootstrapRunner 启动时使用 BCrypt 自动确保存在
-- ============================================================

INSERT IGNORE INTO `blog_category` (`id`, `name`, `slug`, `description`, `sort_order`) VALUES
(1, '后端架构', 'backend', 'Spring Boot 3、分布式缓存、数据库设计与系统安全实践', 1),
(2, '前端工程', 'frontend', 'Next.js 15、React 19、TypeScript 与 pnpm Monorepo 工程实践', 2),
(3, '云原生与运维', 'devops', 'Docker 容器编排、多项目隔离部署、SSH 隧道与性能调优', 3),
(4, '随笔思考', 'notes', '读书笔记、项目复盘与技术成长记录', 4);

INSERT IGNORE INTO `blog_tag` (`id`, `name`, `slug`, `color`) VALUES
(1, 'Spring Boot 3', 'spring-boot-3', '#10B981'),
(2, 'Spring Security', 'spring-security', '#059669'),
(3, 'Redis', 'redis', '#EF4444'),
(4, 'MySQL 8', 'mysql-8', '#3B82F6'),
(5, 'Next.js 15', 'nextjs-15', '#18181B'),
(6, 'React 19', 'react-19', '#0EA5E9'),
(7, 'TypeScript', 'typescript', '#2563EB'),
(8, 'Monorepo', 'monorepo', '#8B5CF6');

INSERT IGNORE INTO `blog_article` (`id`, `author_id`, `category_id`, `title`, `slug`, `summary`, `content_md`, `status`, `is_pinned`, `views_count`, `likes_count`, `word_count`, `published_at`) VALUES
(1, 1, 1,
 'Spring Boot 3 + Spring Security 6 + Redis 全栈博客完全重构复盘',
 'spring-boot-3-security-redis-blog-rewrite',
 '从旧项目安全审计到全新架构落地：详解 Spring Security 6 无状态 JWT 双 Token、Redis 逻辑库隔离与定时回写 MySQL 缓存一致性实践。',
 '## 为什么要做这次完全重构？\n\n在重构之前，我们对旧版博客做了一次完整代码体检，发现了几类典型隐患：\n\n1. **鉴权失效**：旧版 `SecurityConfig` 放行了 `/api/**`，后台管理接口在服务端完全裸奔；\n2. **缓存黑洞**：文章阅读量与点赞数只往 Redis 写入，从未回读展示也没有同步回 MySQL；\n3. **数据丢失风险**：「关于我」内容只存在 Redis，清库或重启后永久丢失；\n4. **逻辑删除冲突**：`@TableLogic` 自动拼接 `is_delete = 0`，导致后台回收站查询永远为空。\n\n## 核心架构升级\n\n### 1. Spring Security 6 + JWT 双 Token 无状态鉴权\n\n新架构彻底关闭了服务端 Session 与表单跳转，采用标准的 `Access Token (15m) + Refresh Token (7d)` 双令牌机制：\n\n```java\n// 核心链路：请求 -> JwtAuthenticationFilter -> 校验签名与 Redis 黑名单 -> 写入 SecurityContext\nhttp.sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))\n    .authorizeHttpRequests(auth -> auth\n        .requestMatchers("/api/v1/public/**", "/api/v1/auth/**").permitAll()\n        .requestMatchers("/api/v1/admin/**").hasRole("ADMIN")\n        .anyRequest().authenticated());\n```\n\n当用户退出登录时，后端立即删除 Redis 中的 Refresh Token 白名单，并将尚未过期的 Access Token `jti` 写入短期黑名单，实现真正的无状态强退。\n\n### 2. Redis 逻辑库隔离与定时回写\n\n为了避免多服务共用实例时产生键冲突，本系统在 Redis 中独占 **`db 2`** 并统一附加 **`myblog:`** 键前缀，同时引入 30 秒异常退避降级机制。\n\n阅读量与点赞增量先落在 Redis Hash，接口返回时实时叠加 `MySQL 持久值 + Redis 未落库增量`，后台定时任务每 2 分钟批量写回 MySQL，兼顾高并发性能与数据一致性。',
 'PUBLISHED', 1, 128, 16, 620, NOW()),

(2, 1, 2,
 '为什么选择 pnpm Monorepo + Next.js 15 + React 19 重建博客前端？',
 'pnpm-monorepo-nextjs15-react19-architecture',
 '参考 Halo 2 与 Mix Space 的前端工程实践，拆解如何通过 packages/api-client 统一前后台类型契约，并利用 Next.js App Router 实现极致 SEO 与首屏体验。',
 '## 传统双仓库的痛点\n\n旧版博客的前台与后台是两个完全割裂的纯 JS 工程，各自维护一套 `axios` 封装：一边修改了分页参数名或状态码，另一边直到上线才发现报错。\n\n## pnpm Workspace Monorepo 分层\n\n重构后，整个前端收敛在一个 Monorepo 工作区中：\n\n- **`packages/api-client`**：前后台共享的 TypeScript 接口类型、统一 HTTP 客户端、JWT 401 并发无感刷新队列；\n- **`packages/markdown`**：统一的 `markdown-it + Shiki` 渲染管线、安全转义与目录 TOC 提取器；\n- **`apps/web`**：面向读者的 **Next.js 15 App Router** 应用，文章列表与正文在服务端直接渲染为完整 HTML，搜索引擎可直接抓取，首屏告别白屏；\n- **`apps/admin`**：面向博主的 **React 19 + Vite 6** 管理工作台，专注数据看板、沉浸式双栏写作与全链路内容管理。\n\n```ts\n// packages/api-client 统一响应契约\nexport interface ApiResponse<T> {\n  code: number;\n  message: string;\n  data: T;\n  timestamp: string;\n}\n```\n\n## TanStack Query 与乐观更新\n\n服务端数据统一交给 `@tanstack/react-query` 管理缓存与失效，点赞交互采用乐观更新策略——点击瞬间即可响应，网络异常时自动回滚状态。',
 'PUBLISHED', 0, 86, 11, 480, DATE_SUB(NOW(), INTERVAL 2 DAY)),

(3, 1, 3,
 '单台云服务器多项目 Docker 托管：资源与数据零冲突隔离实践',
 'cloud-docker-multi-project-isolation',
 '分享在单台云服务器上安全隔离 MySQL 数据库账号、Redis 逻辑库号以及通过 SSH 本地端口转发实现稳定本地联调的完整方案。',
 '## 多项目共享一台云服务器的四大隔离红线\n\n当一台云服务器同时运行多个个人项目时，最怕“改一个项目把另一个项目搞挂”。我们坚持三层核心隔离原则：\n\n### 1. MySQL 独立库 + 最小权限账号\n\n绝不共用 `root` 或其他项目的数据库账号。为博客单独创建 `my_blog` 数据库和 `myblog` 用户，仅授予 `my_blog.*` 权限，从权限层面杜绝跨库误操作。\n\n### 2. Redis 独立逻辑库 + 命名空间前缀\n\n先通过只读命令 `INFO keyspace` 确认 Redis 逻辑库占用情况，为博客独占分配 `db 2` 并对所有 Key 统一加 `myblog:` 前缀，代码严禁执行 `FLUSHDB`。\n\n### 3. 禁止默认回落本机 Redis\n\n配置模板中 `REDIS_HOST` 不设 `localhost` 默认值，本地联调统一通过 `scripts/cloud-tunnel.ps1` 建立 SSH 隧道访问远程容器，彻底避免“以为连了云端其实连了本机”的隐蔽 Bug。',
 'PUBLISHED', 0, 64, 9, 430, DATE_SUB(NOW(), INTERVAL 5 DAY));

INSERT IGNORE INTO `blog_article_tag` (`article_id`, `tag_id`) VALUES
(1, 1), (1, 2), (1, 3), (1, 4),
(2, 5), (2, 6), (2, 7), (2, 8),
(3, 3), (3, 4);

INSERT IGNORE INTO `blog_notice` (`id`, `title`, `content`, `is_active`, `sort_order`) VALUES
(1, '2.0 全栈重构上线', 'my-blog 已完成 Spring Boot 3 + Next.js 15 + React 19 Monorepo 全栈重构，全面接入云端隔离 MySQL 与 Redis！', 1, 1),
(2, '欢迎交流留言', '文章支持二级评论树与点赞，也欢迎在留言板留下你的足迹与建议。', 1, 2);

INSERT IGNORE INTO `blog_friend_link` (`id`, `name`, `url`, `avatar`, `description`, `sort_order`, `status`) VALUES
(1, 'Spring Official', 'https://spring.io', '', 'Spring Boot & Spring Security 官方文档', 1, 1),
(2, 'Next.js Docs', 'https://nextjs.org/docs', '', 'React 全栈 SSR 框架官方文档', 2, 1),
(3, 'Tailwind CSS', 'https://tailwindcss.com', '', '现代原子化 CSS 框架', 3, 1);

INSERT IGNORE INTO `blog_comment` (`id`, `article_id`, `parent_id`, `reply_to_id`, `reply_to_nickname`, `nickname`, `email`, `content`, `likes_count`, `status`) VALUES
(1, 1, NULL, NULL, NULL, '架构师小明', 'xiaoming@example.com', '用显式 status=TRASH 替换 @TableLogic 回收站确实干净多了，Redis db 2 + myblog: 双重隔离也很稳！', 3, 'APPROVED'),
(2, 1, 1, 1, '架构师小明', 'yunmo', 'admin@myblog.dev', '感谢认可！后面还会继续补充定时回写和压测数据。', 1, 'APPROVED');

INSERT IGNORE INTO `blog_message` (`id`, `nickname`, `email`, `content`, `status`) VALUES
(1, '访客一号', 'guest1@example.com', '恭喜博客 2.0 重构完成，界面简洁清爽，暗色模式很舒服！', 'APPROVED'),
(2, '全栈同行', 'dev@example.com', 'Monorepo + Next.js 15 + Spring Boot 3 这套架构非常扎实，学习了！', 'APPROVED');

INSERT IGNORE INTO `blog_site_setting` (`setting_key`, `setting_value`) VALUES
('site_title', 'yunmo.Notes'),
('site_subtitle', '在复杂系统里，寻找克制而清晰的设计'),
('site_description', '基于 Spring Boot 3 + Next.js 15 + React 19 Monorepo 构建的现代全栈个人技术博客'),
('author_name', 'yunmo'),
('author_role', '全栈开发工程师 · Java & TypeScript'),
('author_bio', '专注 Spring Boot 后端架构、分布式缓存、React/Next.js 前端工程化与 AI 应用落地。'),
('author_avatar', '/avatar.jpg'),
('github_url', 'https://github.com'),
('email', 'admin@myblog.dev'),
('icp_record', ''),
('site_start_date', '2026-07-01'),
('about_md', '## 关于我\n\n你好，我是 **yunmo**，一名热爱工程架构与系统设计的全栈开发者。\n\n### 本站技术栈\n\n- **后端**：Spring Boot 3.4（Java 21）+ Spring Security 6 + JWT 双 Token + MyBatis-Plus + MySQL 8 + 云端 Redis\n- **前端**：pnpm Monorepo + TypeScript + Next.js 15（App Router SSR 前台）+ React 19 & Vite 6（管理后台）+ Tailwind CSS v4 + TanStack Query\n\n### 为什么搭建这个博客？\n\n好记性不如烂笔头。这里记录我在后端架构重构、前端工程化以及云原生部署过程中的每一次踩坑与复盘。欢迎在评论区或留言板交流！');
