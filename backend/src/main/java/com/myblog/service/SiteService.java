package com.myblog.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.myblog.cache.SafeRedisService;
import com.myblog.common.BizException;
import com.myblog.common.RedisKeys;
import com.myblog.dto.FriendLinkUpsertRequest;
import com.myblog.dto.NoticeUpsertRequest;
import com.myblog.entity.*;
import com.myblog.mapper.*;
import com.myblog.vo.ArticleSummaryVO;
import com.myblog.vo.CommentVO;
import com.myblog.vo.DashboardVO;
import com.myblog.vo.SiteOverviewVO;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class SiteService {

    private final BlogSiteSettingMapper settingMapper;
    private final BlogNoticeMapper noticeMapper;
    private final BlogFriendLinkMapper friendLinkMapper;
    private final BlogArticleMapper articleMapper;
    private final BlogCategoryMapper categoryMapper;
    private final BlogTagMapper tagMapper;
    private final BlogCommentMapper commentMapper;
    private final BlogMessageMapper messageMapper;
    private final ArticleService articleService;
    private final InteractionService interactionService;
    private final SafeRedisService redisService;
    private final ObjectMapper objectMapper;

    /**
     * Cache-Aside 读取站点配置与「关于我」：先查云端 Redis 缓存，未命中则回源 MySQL 并回填缓存。
     */
    public Map<String, String> getSettings() {
        var cached = redisService.get(RedisKeys.SITE_SETTINGS_CACHE);
        if (cached.isPresent()) {
            try {
                return objectMapper.readValue(cached.get(), new TypeReference<>() {});
            } catch (Exception ignored) {
            }
        }
        Map<String, String> map = new LinkedHashMap<>();
        settingMapper.selectList(null).forEach(s -> map.put(s.getSettingKey(), s.getSettingValue()));
        try {
            redisService.set(RedisKeys.SITE_SETTINGS_CACHE, objectMapper.writeValueAsString(map), Duration.ofMinutes(10));
        } catch (Exception ignored) {
        }
        return map;
    }

    /**
     * 更新站点配置与「关于我」：先落库 MySQL，再主动删除 Redis 缓存（Cache-Aside 写策略）。
     */
    @Transactional
    public Map<String, String> updateSettings(Map<String, String> updates) {
        if (updates == null || updates.isEmpty()) {
            return getSettings();
        }
        updates.forEach((k, v) -> {
            if (k == null || k.isBlank() || k.length() > 64) return;
            String val = v == null ? "" : v;
            BlogSiteSetting existing = settingMapper.selectById(k);
            if (existing == null) {
                settingMapper.insert(new BlogSiteSetting(k, val, null));
            } else {
                existing.setSettingValue(val);
                settingMapper.updateById(existing);
            }
        });
        redisService.delete(RedisKeys.SITE_SETTINGS_CACHE);
        return getSettings();
    }

    public SiteOverviewVO getOverview() {
        long articleCount = safeCount(articleMapper.selectCount(
                new LambdaQueryWrapper<BlogArticle>().eq(BlogArticle::getStatus, ArticleService.STATUS_PUBLISHED)));
        long categoryCount = safeCount(categoryMapper.selectCount(null));
        long tagCount = safeCount(tagMapper.selectCount(null));

        long pendingViews = redisService.hashGetAllAsLongMap(RedisKeys.ARTICLE_VIEWS_DELTA).values()
                .stream().mapToLong(Long::longValue).sum();
        long pendingLikes = redisService.hashGetAllAsLongMap(RedisKeys.ARTICLE_LIKES_DELTA).values()
                .stream().mapToLong(Long::longValue).sum();

        long totalViews = Math.max(0L, articleMapper.sumPublishedViews() + pendingViews);
        long totalLikes = Math.max(0L, articleMapper.sumPublishedLikes() + pendingLikes);

        return new SiteOverviewVO(
                getSettings(),
                articleCount,
                categoryCount,
                tagCount,
                totalViews,
                totalLikes,
                listActiveNotices()
        );
    }

    public DashboardVO getDashboard() {
        long published = safeCount(articleMapper.selectCount(
                new LambdaQueryWrapper<BlogArticle>().eq(BlogArticle::getStatus, ArticleService.STATUS_PUBLISHED)));
        long draft = safeCount(articleMapper.selectCount(
                new LambdaQueryWrapper<BlogArticle>().eq(BlogArticle::getStatus, ArticleService.STATUS_DRAFT)));
        long trash = safeCount(articleMapper.selectCount(
                new LambdaQueryWrapper<BlogArticle>().eq(BlogArticle::getStatus, ArticleService.STATUS_TRASH)));

        long pendingViews = redisService.hashGetAllAsLongMap(RedisKeys.ARTICLE_VIEWS_DELTA).values()
                .stream().mapToLong(Long::longValue).sum();
        long pendingLikes = redisService.hashGetAllAsLongMap(RedisKeys.ARTICLE_LIKES_DELTA).values()
                .stream().mapToLong(Long::longValue).sum();

        List<BlogArticle> recentRaw = articleMapper.selectList(new LambdaQueryWrapper<BlogArticle>()
                .select(BlogArticle::getId, BlogArticle::getCategoryId, BlogArticle::getTitle,
                        BlogArticle::getSlug, BlogArticle::getSummary, BlogArticle::getStatus,
                        BlogArticle::getIsPinned, BlogArticle::getViewsCount, BlogArticle::getLikesCount,
                        BlogArticle::getWordCount, BlogArticle::getPublishedAt, BlogArticle::getCreatedAt, BlogArticle::getUpdatedAt)
                .ne(BlogArticle::getStatus, ArticleService.STATUS_TRASH)
                .orderByDesc(BlogArticle::getUpdatedAt)
                .last("LIMIT 5"));
        List<ArticleSummaryVO> recentArticles = articleService.enrichSummaries(recentRaw);

        List<BlogComment> recentCommentsRaw = commentMapper.selectList(new LambdaQueryWrapper<BlogComment>()
                .orderByDesc(BlogComment::getCreatedAt)
                .last("LIMIT 5"));
        List<CommentVO> recentComments = interactionService.enrichAdminComments(recentCommentsRaw);

        return new DashboardVO(
                published, draft, trash,
                Math.max(0L, articleMapper.sumPublishedViews() + pendingViews),
                Math.max(0L, articleMapper.sumPublishedLikes() + pendingLikes),
                safeCount(categoryMapper.selectCount(null)),
                safeCount(tagMapper.selectCount(null)),
                safeCount(commentMapper.selectCount(null)),
                safeCount(messageMapper.selectCount(null)),
                redisService.ping(),
                recentArticles,
                recentComments
        );
    }

    /* ==================== 公告管理 ==================== */

    public List<BlogNotice> listActiveNotices() {
        return noticeMapper.selectList(new LambdaQueryWrapper<BlogNotice>()
                .eq(BlogNotice::getIsActive, true)
                .orderByAsc(BlogNotice::getSortOrder)
                .orderByDesc(BlogNotice::getCreatedAt));
    }

    public List<BlogNotice> listAllNotices() {
        return noticeMapper.selectList(new LambdaQueryWrapper<BlogNotice>()
                .orderByAsc(BlogNotice::getSortOrder)
                .orderByDesc(BlogNotice::getCreatedAt));
    }

    public BlogNotice createNotice(NoticeUpsertRequest req) {
        BlogNotice n = new BlogNotice();
        n.setTitle(req.title().trim());
        n.setContent(req.content().trim());
        n.setIsActive(req.isActive() == null || req.isActive());
        n.setSortOrder(req.sortOrder() == null ? 0 : req.sortOrder());
        noticeMapper.insert(n);
        return n;
    }

    public BlogNotice updateNotice(Long id, NoticeUpsertRequest req) {
        BlogNotice n = noticeMapper.selectById(id);
        if (n == null) throw BizException.notFound("公告不存在");
        n.setTitle(req.title().trim());
        n.setContent(req.content().trim());
        if (req.isActive() != null) n.setIsActive(req.isActive());
        if (req.sortOrder() != null) n.setSortOrder(req.sortOrder());
        noticeMapper.updateById(n);
        return n;
    }

    public void deleteNotice(Long id) {
        noticeMapper.deleteById(id);
    }

    /* ==================== 友链管理 ==================== */

    public List<BlogFriendLink> listPublicFriendLinks() {
        return friendLinkMapper.selectList(new LambdaQueryWrapper<BlogFriendLink>()
                .eq(BlogFriendLink::getStatus, 1)
                .orderByAsc(BlogFriendLink::getSortOrder)
                .orderByDesc(BlogFriendLink::getCreatedAt));
    }

    public List<BlogFriendLink> listAllFriendLinks() {
        return friendLinkMapper.selectList(new LambdaQueryWrapper<BlogFriendLink>()
                .orderByAsc(BlogFriendLink::getSortOrder)
                .orderByDesc(BlogFriendLink::getCreatedAt));
    }

    public BlogFriendLink createFriendLink(FriendLinkUpsertRequest req) {
        BlogFriendLink link = new BlogFriendLink();
        link.setName(req.name().trim());
        link.setUrl(req.url().trim());
        link.setAvatar(req.avatar());
        link.setDescription(req.description());
        link.setSortOrder(req.sortOrder() == null ? 0 : req.sortOrder());
        link.setStatus(req.status() == null ? 1 : req.status());
        friendLinkMapper.insert(link);
        return link;
    }

    public BlogFriendLink updateFriendLink(Long id, FriendLinkUpsertRequest req) {
        BlogFriendLink link = friendLinkMapper.selectById(id);
        if (link == null) throw BizException.notFound("友链不存在");
        link.setName(req.name().trim());
        link.setUrl(req.url().trim());
        link.setAvatar(req.avatar());
        link.setDescription(req.description());
        if (req.sortOrder() != null) link.setSortOrder(req.sortOrder());
        if (req.status() != null) link.setStatus(req.status());
        friendLinkMapper.updateById(link);
        return link;
    }

    public void deleteFriendLink(Long id) {
        friendLinkMapper.deleteById(id);
    }

    private long safeCount(Long c) {
        return c == null ? 0L : c;
    }
}
