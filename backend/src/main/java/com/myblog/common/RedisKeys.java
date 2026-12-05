package com.myblog.common;

/**
 * Redis Key 统一命名空间常量（强制使用 myblog: 前缀 + 独占逻辑库 db 2，实现多应用安全隔离）。
 */
public final class RedisKeys {

    public static final String NAMESPACE = "myblog:";

    /** Refresh Token 有效白名单：myblog:auth:refresh:{jti} -> userId */
    public static final String AUTH_REFRESH_PREFIX = NAMESPACE + "auth:refresh:";
    /** Access Token 主动登出短期黑名单：myblog:auth:blacklist:{jti} -> "1" */
    public static final String AUTH_BLACKLIST_PREFIX = NAMESPACE + "auth:blacklist:";

    /** 文章浏览量未落库增量 Hash：field=articleId, value=delta */
    public static final String ARTICLE_VIEWS_DELTA = NAMESPACE + "article:views:delta";
    /** 单 IP 30 分钟内浏览去重标记：myblog:article:views:uv:{articleId}:{ipHash} */
    public static final String ARTICLE_VIEWS_UV_PREFIX = NAMESPACE + "article:views:uv:";

    /** 文章点赞未落库净增量 Hash：field=articleId, value=delta（可正可负） */
    public static final String ARTICLE_LIKES_DELTA = NAMESPACE + "article:likes:delta";
    /** 客户端点赞状态去重键：myblog:article:liked:{articleId}:{clientHash} */
    public static final String ARTICLE_LIKED_PREFIX = NAMESPACE + "article:liked:";

    /** 评论点赞状态去重键：myblog:comment:liked:{commentId}:{clientHash} */
    public static final String COMMENT_LIKED_PREFIX = NAMESPACE + "comment:liked:";

    /** 站点与关于我配置读缓存（MySQL 为权威存储，修改时主动删缓存） */
    public static final String SITE_SETTINGS_CACHE = NAMESPACE + "site:settings";

    /** 接口限流键前缀：myblog:ratelimit:{scene}:{ip} */
    public static final String RATE_LIMIT_PREFIX = NAMESPACE + "ratelimit:";

    private RedisKeys() {
    }
}
