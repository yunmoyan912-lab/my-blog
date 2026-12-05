package com.myblog.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.myblog.cache.SafeRedisService;
import com.myblog.common.BizException;
import com.myblog.common.PageResult;
import com.myblog.common.RedisKeys;
import com.myblog.common.SlugUtils;
import com.myblog.dto.ArticleUpsertRequest;
import com.myblog.entity.*;
import com.myblog.mapper.*;
import com.myblog.vo.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ArticleService {

    public static final String STATUS_DRAFT = "DRAFT";
    public static final String STATUS_PUBLISHED = "PUBLISHED";
    public static final String STATUS_TRASH = "TRASH";

    private final BlogArticleMapper articleMapper;
    private final BlogCategoryMapper categoryMapper;
    private final BlogTagMapper tagMapper;
    private final BlogArticleTagMapper articleTagMapper;
    private final BlogCommentMapper commentMapper;
    private final SafeRedisService redisService;

    /**
     * 前台文章分页列表：按需过滤大字段 content_md，批量装配分类、标签与 Redis 未落库增量（零 N+1）。
     */
    public PageResult<ArticleSummaryVO> listPublicArticles(int page, int size, String categorySlug, String tagSlug, String keyword) {
        int safePage = Math.max(1, page);
        int safeSize = Math.min(50, Math.max(1, size));

        Long filterCategoryId = null;
        if (categorySlug != null && !categorySlug.isBlank()) {
            BlogCategory cat = categoryMapper.selectOne(new LambdaQueryWrapper<BlogCategory>().eq(BlogCategory::getSlug, categorySlug.trim()));
            if (cat == null) {
                return PageResult.of(List.of(), 0, safePage, safeSize);
            }
            filterCategoryId = cat.getId();
        }

        List<Long> filterArticleIdsByTag = null;
        if (tagSlug != null && !tagSlug.isBlank()) {
            BlogTag tag = tagMapper.selectOne(new LambdaQueryWrapper<BlogTag>().eq(BlogTag::getSlug, tagSlug.trim()));
            if (tag == null) {
                return PageResult.of(List.of(), 0, safePage, safeSize);
            }
            filterArticleIdsByTag = articleTagMapper.selectList(
                    new LambdaQueryWrapper<BlogArticleTag>().eq(BlogArticleTag::getTagId, tag.getId())
            ).stream().map(BlogArticleTag::getArticleId).toList();
            if (filterArticleIdsByTag.isEmpty()) {
                return PageResult.of(List.of(), 0, safePage, safeSize);
            }
        }

        LambdaQueryWrapper<BlogArticle> wrapper = buildSummarySelectWrapper()
                .eq(BlogArticle::getStatus, STATUS_PUBLISHED)
                .eq(filterCategoryId != null, BlogArticle::getCategoryId, filterCategoryId)
                .in(filterArticleIdsByTag != null, BlogArticle::getId, filterArticleIdsByTag);

        if (keyword != null && !keyword.isBlank()) {
            String kw = keyword.trim();
            wrapper.and(w -> w.like(BlogArticle::getTitle, kw).or().like(BlogArticle::getSummary, kw));
        }

        wrapper.orderByDesc(BlogArticle::getIsPinned)
                .orderByDesc(BlogArticle::getPublishedAt)
                .orderByDesc(BlogArticle::getId);

        Page<BlogArticle> pageResult = articleMapper.selectPage(new Page<>(safePage, safeSize), wrapper);
        List<ArticleSummaryVO> vos = enrichSummaries(pageResult.getRecords());
        return PageResult.of(vos, pageResult.getTotal(), pageResult.getCurrent(), pageResult.getSize());
    }

    /**
     * 前台文章详情：校验文章已发布后才做 30 分钟 IP 去重浏览量自增，并返回上下篇与真实计数。
     */
    public ArticleDetailVO getPublicArticle(String slugOrId, String clientIp, String clientHash) {
        BlogArticle article = findBySlugOrId(slugOrId);
        if (article == null || !STATUS_PUBLISHED.equals(article.getStatus())) {
            throw BizException.notFound("文章不存在或尚未发布");
        }

        // 仅在文章真实存在且已发布后，才执行 30 分钟同 IP 去重浏览计数
        String uvKey = RedisKeys.ARTICLE_VIEWS_UV_PREFIX + article.getId() + ":" + clientIp;
        if (redisService.setIfAbsent(uvKey, "1", Duration.ofMinutes(30))) {
            redisService.hashIncrement(RedisKeys.ARTICLE_VIEWS_DELTA, String.valueOf(article.getId()), 1L);
        }

        long views = safeLong(article.getViewsCount())
                + redisService.hashGetLong(RedisKeys.ARTICLE_VIEWS_DELTA, String.valueOf(article.getId()));
        long likes = Math.max(0L, safeLong(article.getLikesCount())
                + redisService.hashGetLong(RedisKeys.ARTICLE_LIKES_DELTA, String.valueOf(article.getId())));
        boolean liked = redisService.exists(RedisKeys.ARTICLE_LIKED_PREFIX + article.getId() + ":" + clientHash);

        BlogCategory cat = article.getCategoryId() != null ? categoryMapper.selectById(article.getCategoryId()) : null;
        List<TagVO> tags = loadTagsForSingleArticle(article.getId());

        // 查询相邻已发布文章（按 publishedAt / id 排序）
        ArticleDetailVO.ArticleNavVO prev = findAdjacentArticle(article, true);
        ArticleDetailVO.ArticleNavVO next = findAdjacentArticle(article, false);

        return new ArticleDetailVO(
                article.getId(),
                article.getTitle(),
                article.getSlug(),
                article.getSummary(),
                article.getContentMd(),
                article.getCoverUrl(),
                article.getStatus(),
                Boolean.TRUE.equals(article.getIsPinned()),
                views,
                likes,
                liked,
                article.getWordCount() == null ? 0 : article.getWordCount(),
                cat != null ? cat.getId() : null,
                cat != null ? cat.getName() : null,
                cat != null ? cat.getSlug() : null,
                tags,
                article.getPublishedAt(),
                article.getCreatedAt(),
                article.getUpdatedAt(),
                prev,
                next
        );
    }

    /**
     * 前台文章点赞/取消点赞（基于云端 Redis db2 去重 + 净增量 Hash 定时回写 MySQL）。
     */
    public LikeResultVO toggleLike(Long articleId, String clientHash) {
        BlogArticle article = articleMapper.selectById(articleId);
        if (article == null || !STATUS_PUBLISHED.equals(article.getStatus())) {
            throw BizException.notFound("文章不存在");
        }
        String likedKey = RedisKeys.ARTICLE_LIKED_PREFIX + articleId + ":" + clientHash;
        boolean alreadyLiked = redisService.exists(likedKey);
        boolean nowLiked;
        if (alreadyLiked) {
            redisService.delete(likedKey);
            redisService.hashIncrement(RedisKeys.ARTICLE_LIKES_DELTA, String.valueOf(articleId), -1L);
            nowLiked = false;
        } else {
            redisService.set(likedKey, "1", Duration.ofDays(30));
            redisService.hashIncrement(RedisKeys.ARTICLE_LIKES_DELTA, String.valueOf(articleId), 1L);
            nowLiked = true;
        }
        long currentLikes = Math.max(0L, safeLong(article.getLikesCount())
                + redisService.hashGetLong(RedisKeys.ARTICLE_LIKES_DELTA, String.valueOf(articleId)));
        return new LikeResultVO(nowLiked, currentLikes);
    }

    /**
     * 归档列表：仅查轻量摘要字段，绝不拉取正文 longtext。
     */
    public List<ArticleSummaryVO> listArchives() {
        List<BlogArticle> list = articleMapper.selectList(buildSummarySelectWrapper()
                .eq(BlogArticle::getStatus, STATUS_PUBLISHED)
                .orderByDesc(BlogArticle::getPublishedAt)
                .orderByDesc(BlogArticle::getId));
        return enrichSummaries(list);
    }

    /* ==================== 后台管理接口 ==================== */

    public PageResult<ArticleSummaryVO> listAdminArticles(int page, int size, String status, Long categoryId, String keyword) {
        int safePage = Math.max(1, page);
        int safeSize = Math.min(50, Math.max(1, size));

        LambdaQueryWrapper<BlogArticle> wrapper = buildSummarySelectWrapper()
                .eq(categoryId != null, BlogArticle::getCategoryId, categoryId);

        if (status != null && !status.isBlank() && !"ALL".equalsIgnoreCase(status)) {
            wrapper.eq(BlogArticle::getStatus, status.trim().toUpperCase(Locale.ROOT));
        } else {
            // 默认全部列表不含回收站，回收站通过 status=TRASH 单独查看
            wrapper.ne(BlogArticle::getStatus, STATUS_TRASH);
        }

        if (keyword != null && !keyword.isBlank()) {
            String kw = keyword.trim();
            wrapper.and(w -> w.like(BlogArticle::getTitle, kw).or().like(BlogArticle::getSlug, kw));
        }

        wrapper.orderByDesc(BlogArticle::getIsPinned)
                .orderByDesc(BlogArticle::getUpdatedAt)
                .orderByDesc(BlogArticle::getId);

        Page<BlogArticle> result = articleMapper.selectPage(new Page<>(safePage, safeSize), wrapper);
        return PageResult.of(enrichSummaries(result.getRecords()), result.getTotal(), result.getCurrent(), result.getSize());
    }

    /** 后台编辑获取文章详情：严禁增加公开浏览量！ */
    public ArticleDetailVO getAdminArticle(Long id) {
        BlogArticle article = articleMapper.selectById(id);
        if (article == null) {
            throw BizException.notFound("文章不存在");
        }
        BlogCategory cat = article.getCategoryId() != null ? categoryMapper.selectById(article.getCategoryId()) : null;
        List<TagVO> tags = loadTagsForSingleArticle(article.getId());
        long views = safeLong(article.getViewsCount())
                + redisService.hashGetLong(RedisKeys.ARTICLE_VIEWS_DELTA, String.valueOf(article.getId()));
        long likes = Math.max(0L, safeLong(article.getLikesCount())
                + redisService.hashGetLong(RedisKeys.ARTICLE_LIKES_DELTA, String.valueOf(article.getId())));

        return new ArticleDetailVO(
                article.getId(), article.getTitle(), article.getSlug(), article.getSummary(),
                article.getContentMd(), article.getCoverUrl(), article.getStatus(),
                Boolean.TRUE.equals(article.getIsPinned()), views, likes, false,
                article.getWordCount() == null ? 0 : article.getWordCount(),
                cat != null ? cat.getId() : null,
                cat != null ? cat.getName() : null,
                cat != null ? cat.getSlug() : null,
                tags, article.getPublishedAt(), article.getCreatedAt(), article.getUpdatedAt(),
                null, null
        );
    }

    @Transactional
    public ArticleDetailVO createArticle(ArticleUpsertRequest req, Long authorId) {
        validateCategoryExists(req.categoryId());
        String slug = ensureUniqueSlug(SlugUtils.normalizeOrGenerate(req.slug(), req.title()), null);
        String status = req.status() == null ? STATUS_DRAFT : req.status();

        BlogArticle article = new BlogArticle();
        article.setAuthorId(authorId);
        article.setCategoryId(req.categoryId());
        article.setTitle(req.title().trim());
        article.setSlug(slug);
        article.setSummary(buildSummary(req.summary(), req.contentMd()));
        article.setContentMd(req.contentMd());
        article.setCoverUrl(blankToNull(req.coverUrl()));
        article.setStatus(status);
        article.setIsPinned(Boolean.TRUE.equals(req.isPinned()));
        article.setViewsCount(0L);
        article.setLikesCount(0L);
        article.setWordCount(countWords(req.contentMd()));
        if (STATUS_PUBLISHED.equals(status)) {
            article.setPublishedAt(LocalDateTime.now());
        }
        articleMapper.insert(article);
        replaceArticleTags(article.getId(), req.tagIds());
        return getAdminArticle(article.getId());
    }

    @Transactional
    public ArticleDetailVO updateArticle(Long id, ArticleUpsertRequest req) {
        BlogArticle existing = articleMapper.selectById(id);
        if (existing == null) {
            throw BizException.notFound("文章不存在");
        }
        validateCategoryExists(req.categoryId());
        String slug = ensureUniqueSlug(SlugUtils.normalizeOrGenerate(req.slug(), req.title()), id);
        String status = req.status() == null ? existing.getStatus() : req.status();

        existing.setCategoryId(req.categoryId());
        existing.setTitle(req.title().trim());
        existing.setSlug(slug);
        existing.setSummary(buildSummary(req.summary(), req.contentMd()));
        existing.setContentMd(req.contentMd());
        existing.setCoverUrl(blankToNull(req.coverUrl()));
        existing.setStatus(status);
        if (req.isPinned() != null) {
            existing.setIsPinned(req.isPinned());
        }
        existing.setWordCount(countWords(req.contentMd()));
        if (STATUS_PUBLISHED.equals(status) && existing.getPublishedAt() == null) {
            existing.setPublishedAt(LocalDateTime.now());
        }
        articleMapper.updateById(existing);
        replaceArticleTags(id, req.tagIds());
        return getAdminArticle(id);
    }

    public void togglePin(Long id) {
        BlogArticle article = articleMapper.selectById(id);
        if (article == null) {
            throw BizException.notFound("文章不存在");
        }
        article.setIsPinned(!Boolean.TRUE.equals(article.getIsPinned()));
        articleMapper.updateById(article);
    }

    public void moveToTrash(Long id) {
        BlogArticle article = articleMapper.selectById(id);
        if (article == null) {
            throw BizException.notFound("文章不存在");
        }
        article.setStatus(STATUS_TRASH);
        article.setIsPinned(false);
        article.setDeletedAt(LocalDateTime.now());
        articleMapper.updateById(article);
    }

    public void restoreFromTrash(Long id) {
        BlogArticle article = articleMapper.selectById(id);
        if (article == null) {
            throw BizException.notFound("文章不存在");
        }
        article.setStatus(STATUS_DRAFT);
        article.setDeletedAt(null);
        articleMapper.updateById(article);
    }

    @Transactional
    public void deletePermanently(Long id) {
        BlogArticle article = articleMapper.selectById(id);
        if (article == null) {
            throw BizException.notFound("文章不存在");
        }
        articleTagMapper.delete(new LambdaQueryWrapper<BlogArticleTag>().eq(BlogArticleTag::getArticleId, id));
        commentMapper.delete(new LambdaQueryWrapper<BlogComment>().eq(BlogComment::getArticleId, id));
        articleMapper.deleteById(id);
    }

    /* ==================== 批量装配与辅助方法（杜绝 N+1） ==================== */

    public List<ArticleSummaryVO> enrichSummaries(List<BlogArticle> articles) {
        if (articles == null || articles.isEmpty()) {
            return List.of();
        }
        List<Long> articleIds = articles.stream().map(BlogArticle::getId).toList();
        Set<Long> categoryIds = articles.stream()
                .map(BlogArticle::getCategoryId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());

        Map<Long, BlogCategory> categoryMap = categoryIds.isEmpty()
                ? Map.of()
                : categoryMapper.selectBatchIds(categoryIds).stream()
                        .collect(Collectors.toMap(BlogCategory::getId, Function.identity()));

        // 批量查中间表 + 标签表（最多 2 条 SQL，彻底消除 N+1）
        List<BlogArticleTag> relations = articleTagMapper.selectList(
                new LambdaQueryWrapper<BlogArticleTag>().in(BlogArticleTag::getArticleId, articleIds));
        Set<Long> tagIds = relations.stream().map(BlogArticleTag::getTagId).collect(Collectors.toSet());
        Map<Long, TagVO> tagMap = tagIds.isEmpty()
                ? Map.of()
                : tagMapper.selectBatchIds(tagIds).stream()
                        .collect(Collectors.toMap(BlogTag::getId,
                                t -> new TagVO(t.getId(), t.getName(), t.getSlug(), t.getColor(), 0, t.getCreatedAt())));

        Map<Long, List<TagVO>> articleTagsMap = new HashMap<>();
        for (BlogArticleTag rel : relations) {
            TagVO tagVO = tagMap.get(rel.getTagId());
            if (tagVO != null) {
                articleTagsMap.computeIfAbsent(rel.getArticleId(), k -> new ArrayList<>()).add(tagVO);
            }
        }

        // 一次性读取 Redis 未落库增量 Hash
        Map<Long, Long> viewsDeltaMap = redisService.hashGetAllAsLongMap(RedisKeys.ARTICLE_VIEWS_DELTA);
        Map<Long, Long> likesDeltaMap = redisService.hashGetAllAsLongMap(RedisKeys.ARTICLE_LIKES_DELTA);

        return articles.stream().map(a -> {
            BlogCategory cat = a.getCategoryId() != null ? categoryMap.get(a.getCategoryId()) : null;
            long views = safeLong(a.getViewsCount()) + viewsDeltaMap.getOrDefault(a.getId(), 0L);
            long likes = Math.max(0L, safeLong(a.getLikesCount()) + likesDeltaMap.getOrDefault(a.getId(), 0L));
            return new ArticleSummaryVO(
                    a.getId(),
                    a.getTitle(),
                    a.getSlug(),
                    a.getSummary(),
                    a.getCoverUrl(),
                    a.getStatus(),
                    Boolean.TRUE.equals(a.getIsPinned()),
                    views,
                    likes,
                    a.getWordCount() == null ? 0 : a.getWordCount(),
                    cat != null ? cat.getId() : null,
                    cat != null ? cat.getName() : null,
                    cat != null ? cat.getSlug() : null,
                    articleTagsMap.getOrDefault(a.getId(), List.of()),
                    a.getPublishedAt(),
                    a.getCreatedAt(),
                    a.getUpdatedAt(),
                    a.getDeletedAt()
            );
        }).toList();
    }

    private LambdaQueryWrapper<BlogArticle> buildSummarySelectWrapper() {
        return new LambdaQueryWrapper<BlogArticle>().select(
                BlogArticle::getId, BlogArticle::getAuthorId, BlogArticle::getCategoryId,
                BlogArticle::getTitle, BlogArticle::getSlug, BlogArticle::getSummary,
                BlogArticle::getCoverUrl, BlogArticle::getStatus, BlogArticle::getIsPinned,
                BlogArticle::getViewsCount, BlogArticle::getLikesCount, BlogArticle::getWordCount,
                BlogArticle::getPublishedAt, BlogArticle::getDeletedAt,
                BlogArticle::getCreatedAt, BlogArticle::getUpdatedAt
        );
    }

    private BlogArticle findBySlugOrId(String slugOrId) {
        if (slugOrId == null || slugOrId.isBlank()) return null;
        BlogArticle bySlug = articleMapper.selectOne(new LambdaQueryWrapper<BlogArticle>()
                .eq(BlogArticle::getSlug, slugOrId.trim()));
        if (bySlug != null) return bySlug;
        if (slugOrId.matches("^\\d+$")) {
            return articleMapper.selectById(Long.parseLong(slugOrId));
        }
        return null;
    }

    private ArticleDetailVO.ArticleNavVO findAdjacentArticle(BlogArticle current, boolean prev) {
        LocalDateTime pivot = current.getPublishedAt() != null ? current.getPublishedAt() : current.getCreatedAt();
        LambdaQueryWrapper<BlogArticle> wrapper = new LambdaQueryWrapper<BlogArticle>()
                .select(BlogArticle::getId, BlogArticle::getTitle, BlogArticle::getSlug)
                .eq(BlogArticle::getStatus, STATUS_PUBLISHED)
                .ne(BlogArticle::getId, current.getId());
        if (prev) {
            wrapper.le(BlogArticle::getPublishedAt, pivot)
                    .orderByDesc(BlogArticle::getPublishedAt)
                    .orderByDesc(BlogArticle::getId);
        } else {
            wrapper.ge(BlogArticle::getPublishedAt, pivot)
                    .orderByAsc(BlogArticle::getPublishedAt)
                    .orderByAsc(BlogArticle::getId);
        }
        wrapper.last("LIMIT 1");
        BlogArticle target = articleMapper.selectOne(wrapper);
        return target == null ? null : new ArticleDetailVO.ArticleNavVO(target.getId(), target.getTitle(), target.getSlug());
    }

    private List<TagVO> loadTagsForSingleArticle(Long articleId) {
        List<Long> tagIds = articleTagMapper.selectList(
                new LambdaQueryWrapper<BlogArticleTag>().eq(BlogArticleTag::getArticleId, articleId)
        ).stream().map(BlogArticleTag::getTagId).toList();
        if (tagIds.isEmpty()) return List.of();
        return tagMapper.selectBatchIds(tagIds).stream()
                .map(t -> new TagVO(t.getId(), t.getName(), t.getSlug(), t.getColor(), 0, t.getCreatedAt()))
                .toList();
    }

    private void replaceArticleTags(Long articleId, List<Long> tagIds) {
        articleTagMapper.delete(new LambdaQueryWrapper<BlogArticleTag>().eq(BlogArticleTag::getArticleId, articleId));
        if (tagIds == null || tagIds.isEmpty()) return;
        // 去重避免联合主键冲突
        tagIds.stream().filter(Objects::nonNull).distinct().forEach(tagId ->
                articleTagMapper.insert(new BlogArticleTag(articleId, tagId)));
    }

    private void validateCategoryExists(Long categoryId) {
        if (categoryId != null && categoryMapper.selectById(categoryId) == null) {
            throw BizException.badRequest("所选分类不存在");
        }
    }

    private String ensureUniqueSlug(String baseSlug, Long excludeId) {
        String candidate = baseSlug;
        int suffix = 1;
        while (true) {
            Long count = articleMapper.selectCount(new LambdaQueryWrapper<BlogArticle>()
                    .eq(BlogArticle::getSlug, candidate)
                    .ne(excludeId != null, BlogArticle::getId, excludeId));
            if (count == null || count == 0) return candidate;
            candidate = baseSlug + "-" + (++suffix);
        }
    }

    private String buildSummary(String summary, String contentMd) {
        if (summary != null && !summary.isBlank()) return summary.trim();
        String plain = contentMd.replaceAll("```[\\s\\S]*?```", " ")
                .replaceAll("[#>*`\\[\\]()!|_\\-]+", " ")
                .replaceAll("\\s+", " ").trim();
        return plain.length() > 160 ? plain.substring(0, 160) + "..." : plain;
    }

    private int countWords(String contentMd) {
        if (contentMd == null || contentMd.isBlank()) return 0;
        String clean = contentMd.replaceAll("```[\\s\\S]*?```", "")
                .replaceAll("[#>*`\\[\\]()!|\\s]+", "");
        return clean.length();
    }

    private String blankToNull(String s) {
        return (s == null || s.isBlank()) ? null : s.trim();
    }

    private long safeLong(Long v) {
        return v == null ? 0L : v;
    }
}
