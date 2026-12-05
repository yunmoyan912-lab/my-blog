package com.myblog.cache;

import com.myblog.common.RedisKeys;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.script.DefaultRedisScript;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.util.*;
import java.util.concurrent.atomic.AtomicLong;
import java.util.function.Supplier;

/**
 * 云端 Redis 安全操作门面（全部使用 StringRedisTemplate，避免不安全的 JDK/DefaultTyping 反序列化）。
 *
 * <p>核心工程保障：</p>
 * <ol>
 *   <li><b>命名空间防误操作校验</b>：强制校验所有 Key 必须以 {@code myblog:} 开头，且不暴露任何 FLUSH 命令；</li>
 *   <li><b>30 秒异常退避降级</b>：若华为云隧道短暂抖动，触发异常后自动进入 30s 退避窗口并返回降级默认值，
 *       避免每次请求都阻塞等待 Redis 超时拖垮全站；</li>
 *   <li><b>Lua 原子限流 & Hash 增量拉取</b>：限流计数器与过期时间在单次 Lua 脚本内原子完成，杜绝无过期键泄漏。</li>
 * </ol>
 */
@Slf4j
@Service
public class SafeRedisService {

    private static final long BACKOFF_MILLIS = 30_000L;

    private static final DefaultRedisScript<Long> FIXED_WINDOW_LIMIT_SCRIPT = new DefaultRedisScript<>(
            "local n = redis.call('INCR', KEYS[1]); " +
            "if n == 1 or redis.call('PTTL', KEYS[1]) < 0 then " +
            "  redis.call('PEXPIRE', KEYS[1], ARGV[1]); " +
            "end; " +
            "return n;",
            Long.class
    );

    private final StringRedisTemplate redis;
    private final AtomicLong backoffUntil = new AtomicLong(0);

    public SafeRedisService(StringRedisTemplate redis) {
        this.redis = redis;
    }

    public boolean isAvailable() {
        return System.currentTimeMillis() >= backoffUntil.get();
    }

    private void assertNamespace(String key) {
        if (key == null || !key.startsWith(RedisKeys.NAMESPACE)) {
            throw new IllegalArgumentException("Redis key must start with '" + RedisKeys.NAMESPACE + "': " + key);
        }
    }

    private <T> T exec(Supplier<T> action, T fallback) {
        if (!isAvailable()) {
            return fallback;
        }
        try {
            return action.get();
        } catch (RuntimeException ex) {
            backoffUntil.set(System.currentTimeMillis() + BACKOFF_MILLIS);
            log.warn("云端 Redis 暂时不可用，已自动退避降级 30 秒: {}", ex.getMessage());
            return fallback;
        }
    }

    public Optional<String> get(String key) {
        assertNamespace(key);
        return exec(() -> Optional.ofNullable(redis.opsForValue().get(key)), Optional.empty());
    }

    public boolean set(String key, String value, Duration ttl) {
        assertNamespace(key);
        return Boolean.TRUE.equals(exec(() -> {
            if (ttl != null && !ttl.isZero() && !ttl.isNegative()) {
                redis.opsForValue().set(key, value, ttl);
            } else {
                redis.opsForValue().set(key, value);
            }
            return true;
        }, false));
    }

    /** 原子写入（仅当 Key 不存在时成功，用于 30 分钟浏览去重）。 */
    public boolean setIfAbsent(String key, String value, Duration ttl) {
        assertNamespace(key);
        return Boolean.TRUE.equals(exec(() -> redis.opsForValue().setIfAbsent(key, value, ttl), false));
    }

    public boolean exists(String key) {
        assertNamespace(key);
        return Boolean.TRUE.equals(exec(() -> redis.hasKey(key), false));
    }

    public void delete(String key) {
        assertNamespace(key);
        exec(() -> {
            redis.delete(key);
            return null;
        }, null);
    }

    /** Hash 字段原子增减（用于文章阅读量/点赞净增量）。 */
    public long hashIncrement(String key, String field, long delta) {
        assertNamespace(key);
        Long res = exec(() -> redis.opsForHash().increment(key, field, delta), 0L);
        return res == null ? 0L : res;
    }

    public long hashGetLong(String key, String field) {
        assertNamespace(key);
        return exec(() -> {
            Object val = redis.opsForHash().get(key, field);
            if (val == null) return 0L;
            return Long.parseLong(val.toString());
        }, 0L);
    }

    public Map<Long, Long> hashGetAllAsLongMap(String key) {
        assertNamespace(key);
        return exec(() -> {
            Map<Object, Object> raw = redis.opsForHash().entries(key);
            if (raw.isEmpty()) return Collections.emptyMap();
            Map<Long, Long> result = new HashMap<>(raw.size());
            raw.forEach((k, v) -> {
                try {
                    result.put(Long.parseLong(k.toString()), Long.parseLong(v.toString()));
                } catch (NumberFormatException ignored) {
                }
            });
            return result;
        }, Collections.emptyMap());
    }

    /**
     * 定时回写 MySQL 后扣除已同步的增量（用 increment(-synced) 而非直接 HDEL，避免并发增量丢失）。
     */
    public void hashDeductOrClean(String key, String field, long syncedDelta) {
        assertNamespace(key);
        exec(() -> {
            Long remaining = redis.opsForHash().increment(key, field, -syncedDelta);
            if (remaining != null && remaining == 0L) {
                redis.opsForHash().delete(key, field);
            }
            return null;
        }, null);
    }

    /**
     * Lua 固定窗口限流：超过 maxRequests 返回 false（Redis 不可用时放行，不阻断正常业务）。
     */
    public boolean allowRequest(String scene, String identifier, int maxRequests, Duration window) {
        String key = RedisKeys.RATE_LIMIT_PREFIX + scene + ":" + identifier;
        Long count = exec(() -> redis.execute(
                FIXED_WINDOW_LIMIT_SCRIPT,
                List.of(key),
                String.valueOf(Math.max(1000L, window.toMillis()))
        ), -1L);
        return count == null || count < 0 || count <= maxRequests;
    }

    public String ping() {
        return exec(() -> {
            var factory = redis.getConnectionFactory();
            if (factory == null) return "NO_FACTORY";
            try (var conn = factory.getConnection()) {
                return conn.ping();
            }
        }, "DEGRADED");
    }
}
