# my-blog 2.0 — 现代全栈个人技术博客系统

[![Java](https://img.shields.io/badge/Java-21-ED8B00?logo=openjdk&logoColor=white)](https://openjdk.org/)
[![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.4.3-6DB33F?logo=springboot&logoColor=white)](https://spring.io/projects/spring-boot)
[![Next.js](https://img.shields.io/badge/Next.js-15.2-000000?logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![MySQL](https://img.shields.io/badge/MySQL-8.0-4479A1?logo=mysql&logoColor=white)](https://www.mysql.com/)
[![Redis](https://img.shields.io/badge/Redis-Isolated%20DB-DC382D?logo=redis&logoColor=white)](https://redis.io/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)

一个基于 **Spring Boot 3.4 (Java 21)** + **Spring Security 6 (JWT 双 Token)** + **MySQL 8 & Redis** + **pnpm Workspace Monorepo (Next.js 15 App Router SSR 前台 + React 19 Vite 管理后台)** 构建的现代全栈博客系统。

项目从传统前后端割裂架构完整演进重构而来，聚焦**无状态安全认证、缓存一致性与故障降级、SSR 搜索引擎优化、前后台强类型契约共享**等核心工程实践。

---

## 系统架构

```mermaid
flowchart LR
    subgraph Frontend["前端 pnpm Workspace Monorepo (TypeScript 5.8)"]
        Web["apps/web\nNext.js 15 App Router (SSR)\nTailwind CSS v4 + TanStack Query"]
        Admin["apps/admin\nReact 19 + Vite 6 (SPA)\nReact Router v7 + 双栏写作台"]
        PkgApi["packages/api-client\n跨端 Fetch 客户端 + 401 单飞刷新队列"]
        PkgMd["packages/markdown\nmarkdown-it + Shiki 双主题高亮 + TOC"]
        Web --> PkgApi
        Web --> PkgMd
        Admin --> PkgApi
        Admin --> PkgMd
    end

    subgraph Backend["后端 Spring Boot 3.4.3 (Java 21)"]
        Sec["Spring Security 6\nJwtAuthenticationFilter (Stateless)"]
        Ctrl["REST API Controllers\n/public · /auth · /admin"]
        Svc["业务服务层\nArticle / Auth / Interaction / Taxonomy / Site"]
        RedisWrap["SafeRedisService\n30s 异常退避熔断降级"]
        SyncTask["ArticleStatsSyncTask\n定时批量回写浏览/点赞增量"]
        Sec --> Ctrl --> Svc
        Svc --> RedisWrap
        SyncTask --> RedisWrap
    end

    subgraph Storage["数据与缓存层"]
        MySQL[("MySQL 8.0\n10 张规范化表 (my_blog)")]
        Redis[("Redis\n独立逻辑库 db 2 + myblog: 前缀")]
    end

    PkgApi -->|RESTful JSON / Bearer JWT| Sec
    Svc -->|MyBatis-Plus 3.5| MySQL
    SyncTask -->|Batch Update| MySQL
    RedisWrap -->|Lettuce Pool| Redis
```

---

## 核心工程亮点

### 1. 无状态 JWT 双 Token 认证与并发无感续期
- **双令牌机制**：彻底关闭服务端 Session，采用 `Access Token (15m)` + `Refresh Token (7d)` 双令牌方案（JJWT 0.12 + HS256），按令牌类型（`access` / `refresh`）严格隔离权限边界。
- **令牌轮换与主动强退**：刷新接口执行 **Refresh Token Rotation**（旧令牌立即失效并签发新令牌对）；退出登录时删除 Redis Refresh 白名单，并将未过期的 Access Token `jti` 写入短期黑名单，实现真正的无状态强退。
- **前端 401 单飞刷新队列（Single-Flight Refresh Queue）**：在 `packages/api-client` 中封装并发锁，多个并发请求同时命中 `401` 时仅发起一次 `/api/v1/auth/refresh`，其余请求挂起等待新 Token 后自动重放，彻底避免并发刷新风暴。

### 2. 缓存一致性、定时回写与 Redis 故障降级
- **读时合并 + 定时批量回写**：文章浏览量与点赞增量优先写入 Redis Hash 承接高并发写压；查询接口实时合并 `MySQL 持久值 + Redis 未落库增量`，并由 `ArticleStatsSyncTask` 定时任务批量回写 MySQL，兼顾响应速度与数据最终一致性。
- **30 秒异常退避降级**：封装 `SafeRedisService`，当 Redis 不可用或网络抖动时自动触发 30 秒退避窗口，平滑降级至 MySQL 直查，确保主业务零雪崩。
- **多项目零冲突隔离**：独立数据库 `my_blog` + 最小权限账号，Redis 独占逻辑库 `db 2` 与全局命名空间前缀 `myblog:`，配置文件不设本机默认值，防止开发联调时静默连错实例。

### 3. 显式文章生命周期状态机（解决 ORM 逻辑删除冲突）
- 摒弃易与回收站查询冲突的 `@TableLogic` 全局过滤，改用显式状态字段 `DRAFT / PUBLISHED / TRASH` 配合 `published_at`、`deleted_at` 时间戳，完整支持草稿箱、发布、移入回收站、一键恢复及彻底删除。

### 4. pnpm Monorepo 工程化与极致阅读体验
- **强类型跨端共享**：前后台共用 `@myblog/api-client` 类型定义与 `@myblog/markdown` 渲染管线（`markdown-it` + **Shiki** 亮/暗双主题代码高亮 + XSS 防护 + 自动标题锚点与目录 TOC 提取），前后端联调零契约漂移。
- **Next.js 15 App Router SSR + 动态 SEO**：文章列表与正文在服务端渲染为完整 HTML，配合 `generateMetadata` 动态生成标题与摘要元数据，提升首屏加载速度与搜索引擎收录。

---

## 功能特性

| 模块 | 核心功能 |
| :--- | :--- |
| **前台阅读 (`apps/web`)** | Bento 风格首页、文章 SSR 列表与详情、三栏沉浸式阅读与动态目录（TOC）、`⌘K` 全局搜索、亮/暗双主题切换、分类与标签专题页、时间轴归档、乐观更新点赞、二级嵌套评论树、留言板、友链展示、关于我 |
| **管理后台 (`apps/admin`)** | 实时数据看板（文章/草稿/回收站/浏览/点赞/待审评论统计）、文章全生命周期管理与回收站恢复、双栏实时预览 Markdown 写作台、分类与标签 CRUD、评论与留言审核管理、站点公告与友链管理、站点信息与「关于我」在线配置 |
| **后端服务 (`backend`)** | RESTful `/api/v1` 分层接口、统一响应体与全局异常处理、Jakarta Bean Validation 参数校验、Springdoc OpenAPI 3 / Swagger UI 自动文档、首次启动自动初始化 BCrypt 管理员账号 |

---

## 技术栈

| 层级 | 技术选型 |
| :--- | :--- |
| **后端核心** | Java 21 · Spring Boot 3.4.3 · Spring Security 6 · MyBatis-Plus 3.5.10 · JJWT 0.12.6 · Springdoc OpenAPI 2.8.5 |
| **数据存储** | MySQL 8.0 (`utf8mb4`) · HikariCP · Redis (Lettuce + Commons Pool2) |
| **前端工程** | pnpm 11 Workspace Monorepo · TypeScript 5.8 · Tailwind CSS v4 · TanStack Query v5 |
| **前台应用** | Next.js 15.2 (App Router SSR) · React 19 · Lucide Icons |
| **管理后台** | React 19 · Vite 6.2 · React Router v7 |
| **内容渲染** | `markdown-it` 14 · `Shiki` 3 (双主题代码高亮) |

---

## 目录结构

```text
my-blog/
├── backend/                          # Spring Boot 3.4 后端工程 (Java 21)
│   ├── pom.xml
│   └── src/
│       ├── main/java/com/myblog/
│       │   ├── cache/                # SafeRedisService 熔断降级封装
│       │   ├── common/               # ApiResponse / PageResult / 全局异常 / RedisKeys / 工具类
│       │   ├── config/               # SecurityConfig / MybatisPlus / OpenAPI / AdminBootstrapRunner
│       │   ├── controller/           # PublicBlogController / AuthController / AdminController
│       │   ├── dto/                  # Java Record 请求参数与校验契约
│       │   ├── entity/               # 10 张核心表实体映射
│       │   ├── mapper/               # MyBatis-Plus Mapper
│       │   ├── security/             # JwtTokenProvider / JwtAuthenticationFilter / LoginUser
│       │   ├── service/              # 核心业务逻辑层
│       │   ├── task/                 # ArticleStatsSyncTask 定时增量回写任务
│       │   └── vo/                   # 视图响应对象
│       └── test/java/com/myblog/     # JWT 双令牌核心单元测试
├── frontend/                         # pnpm Workspace 前端 Monorepo
│   ├── pnpm-workspace.yaml
│   ├── apps/
│   │   ├── web/                      # Next.js 15 App Router SSR 前台
│   │   └── admin/                    # React 19 + Vite 6 管理工作台
│   └── packages/
│       ├── api-client/               # 共享强类型 API 客户端与 401 单飞刷新队列
│       └── markdown/                 # 共享 Markdown + Shiki 渲染与 TOC 提取包
├── sql/
│   └── schema.sql                    # MySQL 8 规范化 10 表 DDL 与幂等种子数据
├── scripts/
│   └── cloud-tunnel.ps1              # 可选：远程数据库/Redis SSH 本地端口转发脚本
├── .env.example                      # 环境变量模板（禁止提交真实 .env）
└── LICENSE                           # MIT License
```

---

## 核心 API 概览

后端启动后可访问 Swagger UI 查看完整在线接口文档：`http://localhost:8080/swagger-ui.html`

- **公开接口 (`/api/v1/public/**`)**：站点概览、文章分页/搜索/详情、浏览量与点赞、分类/标签/归档、评论列表与发表、留言板、公告、友链、关于我
- **认证接口 (`/api/v1/auth/**`)**：登录签发双 Token (`POST /login`)、刷新令牌轮换 (`POST /refresh`)、主动登出拉黑 (`POST /logout`)
- **管理接口 (`/api/v1/admin/**`，需 `ROLE_ADMIN`)**：数据看板、文章增删改与回收站恢复、分类/标签/评论/留言/公告/友链/站点配置全量管理

---

## 快速启动

### 环境要求
- **JDK 21** & **Maven 3.9+**
- **Node.js 20+** & **pnpm 10+**
- **MySQL 8.0** & **Redis 6/7**

### 1. 初始化数据库
在 MySQL 8 中执行初始化脚本（自动建库 `my_blog`、10 张规范化表及幂等示例数据）：
```bash
mysql -u root -p < sql/schema.sql
```

### 2. 配置环境变量
复制根目录模板并填写本地或云端数据库/Redis 凭据与随机 `JWT_SECRET`（至少 32 字节）：
```bash
cp .env.example .env
```
> 若使用远程服务器容器，可通过环境变量 `CLOUD_SSH_HOST`、`CLOUD_SSH_KEY` 配合 `scripts/cloud-tunnel.ps1` 一键建立 SSH 端口转发隧道。

### 3. 启动后端服务（端口 `8080`）
```bash
cd backend
mvn spring-boot:run
```
- 首次启动由 `AdminBootstrapRunner` 自动使用 BCrypt 初始化默认管理员账号：`admin` / `Admin@123456`（可通过 `DEFAULT_ADMIN_PASSWORD` 覆盖，上线前请务必修改）。
- 运行后端单元测试：`mvn test`

### 4. 启动前端 Monorepo
```bash
cd frontend
pnpm install

# 启动 Next.js 15 SSR 前台 (http://localhost:3000)
pnpm dev:web

# 新开终端启动 React 19 管理后台 (http://localhost:5173)
pnpm dev:admin
```
- 全量类型检查与生产构建：
```bash
pnpm typecheck
pnpm build
```

---

## License

本项目基于 [MIT License](./LICENSE) 开源。
