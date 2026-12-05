package com.myblog.controller;

import com.myblog.common.ApiResponse;
import com.myblog.common.IpUtils;
import com.myblog.common.PageResult;
import com.myblog.dto.CommentCreateRequest;
import com.myblog.dto.MessageCreateRequest;
import com.myblog.entity.BlogFriendLink;
import com.myblog.entity.BlogMessage;
import com.myblog.entity.BlogNotice;
import com.myblog.service.ArticleService;
import com.myblog.service.InteractionService;
import com.myblog.service.SiteService;
import com.myblog.service.TaxonomyService;
import com.myblog.vo.*;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/public")
@RequiredArgsConstructor
public class PublicBlogController {

    private final SiteService siteService;
    private final ArticleService articleService;
    private final TaxonomyService taxonomyService;
    private final InteractionService interactionService;

    @GetMapping("/overview")
    public ApiResponse<SiteOverviewVO> overview() {
        return ApiResponse.ok(siteService.getOverview());
    }

    @GetMapping("/articles")
    public ApiResponse<PageResult<ArticleSummaryVO>> listArticles(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String tag,
            @RequestParam(required = false) String keyword
    ) {
        return ApiResponse.ok(articleService.listPublicArticles(page, size, category, tag, keyword));
    }

    @GetMapping("/articles/{slugOrId}")
    public ApiResponse<ArticleDetailVO> getArticle(@PathVariable String slugOrId, HttpServletRequest request) {
        return ApiResponse.ok(articleService.getPublicArticle(
                slugOrId, IpUtils.getClientIp(request), IpUtils.clientHash(request)));
    }

    @PostMapping("/articles/{articleId}/like")
    public ApiResponse<LikeResultVO> toggleArticleLike(@PathVariable Long articleId, HttpServletRequest request) {
        return ApiResponse.ok(articleService.toggleLike(articleId, IpUtils.clientHash(request)));
    }

    @GetMapping("/archives")
    public ApiResponse<List<ArticleSummaryVO>> listArchives() {
        return ApiResponse.ok(articleService.listArchives());
    }

    @GetMapping("/categories")
    public ApiResponse<List<CategoryVO>> listCategories() {
        return ApiResponse.ok(taxonomyService.listCategories());
    }

    @GetMapping("/tags")
    public ApiResponse<List<TagVO>> listTags() {
        return ApiResponse.ok(taxonomyService.listTags());
    }

    @GetMapping("/articles/{articleId}/comments")
    public ApiResponse<List<CommentVO>> listComments(@PathVariable Long articleId) {
        return ApiResponse.ok(interactionService.listArticleComments(articleId));
    }

    @PostMapping("/articles/{articleId}/comments")
    public ApiResponse<CommentVO> createComment(
            @PathVariable Long articleId,
            @Valid @RequestBody CommentCreateRequest request,
            HttpServletRequest httpRequest
    ) {
        return ApiResponse.ok(interactionService.createComment(articleId, request, IpUtils.getClientIp(httpRequest)));
    }

    @PostMapping("/comments/{commentId}/like")
    public ApiResponse<LikeResultVO> toggleCommentLike(@PathVariable Long commentId, HttpServletRequest request) {
        return ApiResponse.ok(interactionService.toggleCommentLike(commentId, IpUtils.clientHash(request)));
    }

    @GetMapping("/messages")
    public ApiResponse<PageResult<BlogMessage>> listMessages(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return ApiResponse.ok(interactionService.listPublicMessages(page, size));
    }

    @PostMapping("/messages")
    public ApiResponse<BlogMessage> createMessage(
            @Valid @RequestBody MessageCreateRequest request,
            HttpServletRequest httpRequest
    ) {
        return ApiResponse.ok(interactionService.createMessage(request, IpUtils.getClientIp(httpRequest)));
    }

    @GetMapping("/friend-links")
    public ApiResponse<List<BlogFriendLink>> listFriendLinks() {
        return ApiResponse.ok(siteService.listPublicFriendLinks());
    }

    @GetMapping("/notices")
    public ApiResponse<List<BlogNotice>> listNotices() {
        return ApiResponse.ok(siteService.listActiveNotices());
    }

    @GetMapping("/about")
    public ApiResponse<Map<String, String>> about() {
        Map<String, String> settings = siteService.getSettings();
        return ApiResponse.ok(Map.of("aboutMd", settings.getOrDefault("about_md", "")));
    }
}
