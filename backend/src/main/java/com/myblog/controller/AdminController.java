package com.myblog.controller;

import com.myblog.common.ApiResponse;
import com.myblog.common.PageResult;
import com.myblog.dto.*;
import com.myblog.entity.BlogFriendLink;
import com.myblog.entity.BlogMessage;
import com.myblog.entity.BlogNotice;
import com.myblog.security.LoginUser;
import com.myblog.service.ArticleService;
import com.myblog.service.InteractionService;
import com.myblog.service.SiteService;
import com.myblog.service.TaxonomyService;
import com.myblog.vo.*;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * 后台管理统一入口（受 Spring Security 6 {@code hasRole("ADMIN")} 强制保护）。
 */
@RestController
@RequestMapping("/api/v1/admin")
@RequiredArgsConstructor
public class AdminController {

    private final SiteService siteService;
    private final ArticleService articleService;
    private final TaxonomyService taxonomyService;
    private final InteractionService interactionService;

    @GetMapping("/dashboard")
    public ApiResponse<DashboardVO> dashboard() {
        return ApiResponse.ok(siteService.getDashboard());
    }

    /* ==================== 文章管理（含回收站/恢复/彻底删除） ==================== */

    @GetMapping("/articles")
    public ApiResponse<PageResult<ArticleSummaryVO>> listArticles(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) String keyword
    ) {
        return ApiResponse.ok(articleService.listAdminArticles(page, size, status, categoryId, keyword));
    }

    @GetMapping("/articles/{id}")
    public ApiResponse<ArticleDetailVO> getArticle(@PathVariable Long id) {
        return ApiResponse.ok(articleService.getAdminArticle(id));
    }

    @PostMapping("/articles")
    public ApiResponse<ArticleDetailVO> createArticle(
            @Valid @RequestBody ArticleUpsertRequest request,
            @AuthenticationPrincipal LoginUser user
    ) {
        return ApiResponse.ok(articleService.createArticle(request, user.id()));
    }

    @PutMapping("/articles/{id}")
    public ApiResponse<ArticleDetailVO> updateArticle(
            @PathVariable Long id,
            @Valid @RequestBody ArticleUpsertRequest request
    ) {
        return ApiResponse.ok(articleService.updateArticle(id, request));
    }

    @PutMapping("/articles/{id}/pin")
    public ApiResponse<Void> togglePin(@PathVariable Long id) {
        articleService.togglePin(id);
        return ApiResponse.ok();
    }

    @PutMapping("/articles/{id}/trash")
    public ApiResponse<Void> moveToTrash(@PathVariable Long id) {
        articleService.moveToTrash(id);
        return ApiResponse.ok();
    }

    @PutMapping("/articles/{id}/restore")
    public ApiResponse<Void> restoreFromTrash(@PathVariable Long id) {
        articleService.restoreFromTrash(id);
        return ApiResponse.ok();
    }

    @DeleteMapping("/articles/{id}")
    public ApiResponse<Void> deletePermanently(@PathVariable Long id) {
        articleService.deletePermanently(id);
        return ApiResponse.ok();
    }

    /* ==================== 分类 & 标签 ==================== */

    @GetMapping("/categories")
    public ApiResponse<List<CategoryVO>> listCategories() {
        return ApiResponse.ok(taxonomyService.listCategories());
    }

    @PostMapping("/categories")
    public ApiResponse<CategoryVO> createCategory(@Valid @RequestBody CategoryUpsertRequest request) {
        return ApiResponse.ok(taxonomyService.createCategory(request));
    }

    @PutMapping("/categories/{id}")
    public ApiResponse<CategoryVO> updateCategory(@PathVariable Long id, @Valid @RequestBody CategoryUpsertRequest request) {
        return ApiResponse.ok(taxonomyService.updateCategory(id, request));
    }

    @DeleteMapping("/categories/{id}")
    public ApiResponse<Void> deleteCategory(@PathVariable Long id) {
        taxonomyService.deleteCategory(id);
        return ApiResponse.ok();
    }

    @GetMapping("/tags")
    public ApiResponse<List<TagVO>> listTags() {
        return ApiResponse.ok(taxonomyService.listTags());
    }

    @PostMapping("/tags")
    public ApiResponse<TagVO> createTag(@Valid @RequestBody TagUpsertRequest request) {
        return ApiResponse.ok(taxonomyService.createTag(request));
    }

    @PutMapping("/tags/{id}")
    public ApiResponse<TagVO> updateTag(@PathVariable Long id, @Valid @RequestBody TagUpsertRequest request) {
        return ApiResponse.ok(taxonomyService.updateTag(id, request));
    }

    @DeleteMapping("/tags/{id}")
    public ApiResponse<Void> deleteTag(@PathVariable Long id) {
        taxonomyService.deleteTag(id);
        return ApiResponse.ok();
    }

    /* ==================== 评论 & 留言 ==================== */

    @GetMapping("/comments")
    public ApiResponse<PageResult<CommentVO>> listComments(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "15") int size,
            @RequestParam(required = false) String status
    ) {
        return ApiResponse.ok(interactionService.listAdminComments(page, size, status));
    }

    @PutMapping("/comments/{id}/status")
    public ApiResponse<Void> updateCommentStatus(@PathVariable Long id, @Valid @RequestBody StatusUpdateRequest req) {
        interactionService.updateCommentStatus(id, req.status());
        return ApiResponse.ok();
    }

    @DeleteMapping("/comments/{id}")
    public ApiResponse<Void> deleteComment(@PathVariable Long id) {
        interactionService.deleteComment(id);
        return ApiResponse.ok();
    }

    @GetMapping("/messages")
    public ApiResponse<PageResult<BlogMessage>> listMessages(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "15") int size,
            @RequestParam(required = false) String status
    ) {
        return ApiResponse.ok(interactionService.listAdminMessages(page, size, status));
    }

    @PutMapping("/messages/{id}/status")
    public ApiResponse<Void> updateMessageStatus(@PathVariable Long id, @Valid @RequestBody StatusUpdateRequest req) {
        interactionService.updateMessageStatus(id, req.status());
        return ApiResponse.ok();
    }

    @DeleteMapping("/messages/{id}")
    public ApiResponse<Void> deleteMessage(@PathVariable Long id) {
        interactionService.deleteMessage(id);
        return ApiResponse.ok();
    }

    /* ==================== 公告 & 友链 & 站点设置 ==================== */

    @GetMapping("/notices")
    public ApiResponse<List<BlogNotice>> listNotices() {
        return ApiResponse.ok(siteService.listAllNotices());
    }

    @PostMapping("/notices")
    public ApiResponse<BlogNotice> createNotice(@Valid @RequestBody NoticeUpsertRequest request) {
        return ApiResponse.ok(siteService.createNotice(request));
    }

    @PutMapping("/notices/{id}")
    public ApiResponse<BlogNotice> updateNotice(@PathVariable Long id, @Valid @RequestBody NoticeUpsertRequest request) {
        return ApiResponse.ok(siteService.updateNotice(id, request));
    }

    @DeleteMapping("/notices/{id}")
    public ApiResponse<Void> deleteNotice(@PathVariable Long id) {
        siteService.deleteNotice(id);
        return ApiResponse.ok();
    }

    @GetMapping("/friend-links")
    public ApiResponse<List<BlogFriendLink>> listFriendLinks() {
        return ApiResponse.ok(siteService.listAllFriendLinks());
    }

    @PostMapping("/friend-links")
    public ApiResponse<BlogFriendLink> createFriendLink(@Valid @RequestBody FriendLinkUpsertRequest request) {
        return ApiResponse.ok(siteService.createFriendLink(request));
    }

    @PutMapping("/friend-links/{id}")
    public ApiResponse<BlogFriendLink> updateFriendLink(@PathVariable Long id, @Valid @RequestBody FriendLinkUpsertRequest request) {
        return ApiResponse.ok(siteService.updateFriendLink(id, request));
    }

    @DeleteMapping("/friend-links/{id}")
    public ApiResponse<Void> deleteFriendLink(@PathVariable Long id) {
        siteService.deleteFriendLink(id);
        return ApiResponse.ok();
    }

    @GetMapping("/settings")
    public ApiResponse<Map<String, String>> getSettings() {
        return ApiResponse.ok(siteService.getSettings());
    }

    @PutMapping("/settings")
    public ApiResponse<Map<String, String>> updateSettings(@RequestBody Map<String, String> updates) {
        return ApiResponse.ok(siteService.updateSettings(updates));
    }
}
