package com.myblog.task;

import com.myblog.cache.SafeRedisService;
import com.myblog.common.RedisKeys;
import com.myblog.mapper.BlogArticleMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.util.Map;

/**
 * Redis -> MySQL 定时回写任务（每 2 分钟执行一次）。
 *
 * <p>原理（面试高频考点）：</p>
 * <ul>
 *   <li>高并发阅读/点赞先通过 {@code HINCRBY} 落在云端 Redis (db 2)，大幅减轻 MySQL 写压力；</li>
 *   <li>查询文章时实时返回 {@code MySQL持久值 + Redis未落库增量}，用户立即可见最新计数；</li>
 *   <li>本任务定期读取所有非零增量，先执行 MySQL 原子累加，再通过 {@code HINCRBY -synced} 扣减已同步部分，
 *       避免直接 {@code HDEL} 丢失同步期间新进来的并发请求。</li>
 * </ul>
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class ArticleStatsSyncTask {

    private final SafeRedisService redisService;
    private final BlogArticleMapper articleMapper;

    @Scheduled(fixedDelay = 120_000L, initialDelay = 60_000L)
    public void syncArticleStatsToMysql() {
        syncHash(RedisKeys.ARTICLE_VIEWS_DELTA, true);
        syncHash(RedisKeys.ARTICLE_LIKES_DELTA, false);
    }

    private void syncHash(String redisKey, boolean isViews) {
        Map<Long, Long> deltas = redisService.hashGetAllAsLongMap(redisKey);
        if (deltas.isEmpty()) {
            return;
        }
        int synced = 0;
        for (Map.Entry<Long, Long> entry : deltas.entrySet()) {
            Long articleId = entry.getKey();
            Long delta = entry.getValue();
            if (delta == null || delta == 0L) {
                continue;
            }
            try {
                if (isViews) {
                    articleMapper.incrementViews(articleId, delta);
                } else {
                    articleMapper.incrementLikes(articleId, delta);
                }
                redisService.hashDeductOrClean(redisKey, String.valueOf(articleId), delta);
                synced++;
            } catch (Exception ex) {
                log.warn("回写文章 {} {} 增量失败: {}", articleId, isViews ? "浏览量" : "点赞数", ex.getMessage());
            }
        }
        if (synced > 0) {
            log.info("已从云端 Redis db2 回写 {} 篇文章的{}至 MySQL", synced, isViews ? "浏览量" : "点赞数");
        }
    }
}
