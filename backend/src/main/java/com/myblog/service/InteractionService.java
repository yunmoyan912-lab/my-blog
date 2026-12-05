package com.myblog.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.myblog.cache.SafeRedisService;
import com.myblog.common.BizException;
import com.myblog.common.PageResult;
import com.myblog.common.RedisKeys;
import com.myblog.dto.CommentCreateRequest;
import com.myblog.dto.MessageCreateRequest;
import com.myblog.entity.BlogArticle;
import com.myblog.entity.BlogComment;
import com.myblog.entity.BlogMessage;
import com.myblog.mapper.BlogArticleMapper;
import com.myblog.mapper.BlogCommentMapper;
import com.myblog.mapper.BlogMessageMapper;
import com.myblog.vo.CommentVO;
import com.myblog.vo.LikeResultVO;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class InteractionService {

    private final BlogCommentMapper commentMapper;
    private final BlogArticleMapper articleMapper;
    private final BlogMessageMapper messageMapper;
    private final SafeRedisService redisService;

    /**
     * 查询文章的完整二级评论树（单次 SQL 查询后在内存组装父子关系，彻底修复旧版子回复不可见与 N+1 问题）。
     */
    public List<CommentVO> listArticleComments(Long articleId) {
        List<BlogComment> all = commentMapper.selectList(new LambdaQueryWrapper<BlogComment>()
                .eq(BlogComment::getArticleId, articleId)
                .eq(BlogComment::getStatus, "APPROVED")
                .orderByAsc(BlogComment::getCreatedAt));
        if (all.isEmpty()) return List.of();

        Map<Long, List<CommentVO>> childrenMap = new HashMap<>();
        List<BlogComment> roots = new ArrayList<>();
        for (BlogComment c : all) {
            if (c.getParentId() == null) {
                roots.add(c);
            } else {
                childrenMap.computeIfAbsent(c.getParentId(), k -> new ArrayList<>())
                        .add(toPublicCommentVO(c, List.of()));
            }
        }
        // 一级评论最新在前，二级回复按时间正序
        roots.sort(Comparator.comparing(BlogComment::getCreatedAt).reversed());
        return roots.stream()
                .map(r -> toPublicCommentVO(r, childrenMap.getOrDefault(r.getId(), List.of())))
                .toList();
    }

    public CommentVO createComment(Long articleId, CommentCreateRequest req, String clientIp) {
        if (!redisService.allowRequest("comment", clientIp, 5, Duration.ofMinutes(1))) {
            throw BizException.tooManyRequests("评论发送太快了，请稍候再试");
        }
        BlogArticle article = articleMapper.selectById(articleId);
        if (article == null || !ArticleService.STATUS_PUBLISHED.equals(article.getStatus())) {
            throw BizException.notFound("文章不存在");
        }

        Long resolvedParentId = req.parentId();
        String replyToNickname = null;
        if (req.replyToId() != null) {
            BlogComment target = commentMapper.selectById(req.replyToId());
            if (target == null || !articleId.equals(target.getArticleId())) {
                throw BizException.badRequest("被回复的评论不存在");
            }
            replyToNickname = target.getNickname();
            if (resolvedParentId == null) {
                resolvedParentId = target.getParentId() != null ? target.getParentId() : target.getId();
            }
        } else if (resolvedParentId != null) {
            BlogComment parent = commentMapper.selectById(resolvedParentId);
            if (parent == null || !articleId.equals(parent.getArticleId())) {
                throw BizException.badRequest("父级评论不存在");
            }
            replyToNickname = parent.getNickname();
        }

        BlogComment comment = new BlogComment();
        comment.setArticleId(articleId);
        comment.setParentId(resolvedParentId);
        comment.setReplyToId(req.replyToId());
        comment.setReplyToNickname(replyToNickname);
        comment.setNickname(req.nickname().trim());
        comment.setEmail(req.email() == null || req.email().isBlank() ? null : req.email().trim());
        comment.setContent(req.content().trim());
        comment.setIpAddress(clientIp);
        comment.setLikesCount(0L);
        comment.setStatus("APPROVED");
        commentMapper.insert(comment);
        return toPublicCommentVO(comment, List.of());
    }

    public LikeResultVO toggleCommentLike(Long commentId, String clientHash) {
        BlogComment comment = commentMapper.selectById(commentId);
        if (comment == null || !"APPROVED".equals(comment.getStatus())) {
            throw BizException.notFound("评论不存在");
        }
        String key = RedisKeys.COMMENT_LIKED_PREFIX + commentId + ":" + clientHash;
        boolean already = redisService.exists(key);
        long delta = already ? -1L : 1L;
        if (already) {
            redisService.delete(key);
        } else {
            redisService.set(key, "1", Duration.ofDays(30));
        }
        commentMapper.incrementLikes(commentId, delta);
        BlogComment updated = commentMapper.selectById(commentId);
        return new LikeResultVO(!already, updated.getLikesCount() == null ? 0L : updated.getLikesCount());
    }

    public PageResult<CommentVO> listAdminComments(int page, int size, String status) {
        int safePage = Math.max(1, page);
        int safeSize = Math.min(50, Math.max(1, size));
        LambdaQueryWrapper<BlogComment> wrapper = new LambdaQueryWrapper<BlogComment>()
                .eq(status != null && !status.isBlank() && !"ALL".equalsIgnoreCase(status), BlogComment::getStatus, status)
                .orderByDesc(BlogComment::getCreatedAt);
        Page<BlogComment> res = commentMapper.selectPage(new Page<>(safePage, safeSize), wrapper);
        return PageResult.of(enrichAdminComments(res.getRecords()), res.getTotal(), res.getCurrent(), res.getSize());
    }

    public List<CommentVO> enrichAdminComments(List<BlogComment> comments) {
        if (comments.isEmpty()) return List.of();
        Set<Long> articleIds = comments.stream().map(BlogComment::getArticleId).collect(Collectors.toSet());
        Map<Long, String> titleMap = articleMapper.selectList(new LambdaQueryWrapper<BlogArticle>()
                        .select(BlogArticle::getId, BlogArticle::getTitle)
                        .in(BlogArticle::getId, articleIds))
                .stream().collect(Collectors.toMap(BlogArticle::getId, BlogArticle::getTitle));
        return comments.stream().map(c -> new CommentVO(
                c.getId(), c.getArticleId(), titleMap.getOrDefault(c.getArticleId(), "(文章已删)"),
                c.getParentId(), c.getReplyToId(), c.getReplyToNickname(),
                c.getNickname(), c.getEmail(), c.getAvatar(), c.getContent(),
                c.getLikesCount() == null ? 0L : c.getLikesCount(),
                c.getStatus(), c.getCreatedAt(), List.of()
        )).toList();
    }

    public void updateCommentStatus(Long id, String status) {
        if (!Set.of("APPROVED", "PENDING", "DELETED").contains(status)) {
            throw BizException.badRequest("非法评论状态");
        }
        BlogComment c = commentMapper.selectById(id);
        if (c == null) throw BizException.notFound("评论不存在");
        c.setStatus(status);
        commentMapper.updateById(c);
    }

    public void deleteComment(Long id) {
        commentMapper.deleteById(id);
    }

    /* ==================== 留言板 ==================== */

    public PageResult<BlogMessage> listPublicMessages(int page, int size) {
        int safePage = Math.max(1, page);
        int safeSize = Math.min(50, Math.max(1, size));
        Page<BlogMessage> res = messageMapper.selectPage(new Page<>(safePage, safeSize),
                new LambdaQueryWrapper<BlogMessage>()
                        .eq(BlogMessage::getStatus, "APPROVED")
                        .orderByDesc(BlogMessage::getCreatedAt));
        // 前台脱敏不返回邮箱与 IP
        res.getRecords().forEach(m -> {
            m.setEmail(null);
            m.setIpAddress(null);
        });
        return PageResult.of(res.getRecords(), res.getTotal(), res.getCurrent(), res.getSize());
    }

    public BlogMessage createMessage(MessageCreateRequest req, String clientIp) {
        if (!redisService.allowRequest("message", clientIp, 5, Duration.ofMinutes(1))) {
            throw BizException.tooManyRequests("留言过于频繁，请 1 分钟后再试");
        }
        BlogMessage msg = new BlogMessage();
        msg.setNickname(req.nickname().trim());
        msg.setEmail(req.email() == null || req.email().isBlank() ? null : req.email().trim());
        msg.setContent(req.content().trim());
        msg.setIpAddress(clientIp);
        msg.setStatus("APPROVED");
        messageMapper.insert(msg);
        msg.setEmail(null);
        msg.setIpAddress(null);
        return msg;
    }

    public PageResult<BlogMessage> listAdminMessages(int page, int size, String status) {
        int safePage = Math.max(1, page);
        int safeSize = Math.min(50, Math.max(1, size));
        Page<BlogMessage> res = messageMapper.selectPage(new Page<>(safePage, safeSize),
                new LambdaQueryWrapper<BlogMessage>()
                        .eq(status != null && !status.isBlank() && !"ALL".equalsIgnoreCase(status), BlogMessage::getStatus, status)
                        .orderByDesc(BlogMessage::getCreatedAt));
        return PageResult.of(res.getRecords(), res.getTotal(), res.getCurrent(), res.getSize());
    }

    public void updateMessageStatus(Long id, String status) {
        if (!Set.of("APPROVED", "HIDDEN").contains(status)) {
            throw BizException.badRequest("非法留言状态");
        }
        BlogMessage msg = messageMapper.selectById(id);
        if (msg == null) throw BizException.notFound("留言不存在");
        msg.setStatus(status);
        messageMapper.updateById(msg);
    }

    public void deleteMessage(Long id) {
        messageMapper.deleteById(id);
    }

    private CommentVO toPublicCommentVO(BlogComment c, List<CommentVO> replies) {
        return new CommentVO(
                c.getId(), c.getArticleId(), null, c.getParentId(), c.getReplyToId(),
                c.getReplyToNickname(), c.getNickname(), null, c.getAvatar(), c.getContent(),
                c.getLikesCount() == null ? 0L : c.getLikesCount(),
                c.getStatus(), c.getCreatedAt(), replies
        );
    }
}
