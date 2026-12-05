package com.myblog.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.myblog.common.BizException;
import com.myblog.common.SlugUtils;
import com.myblog.dto.CategoryUpsertRequest;
import com.myblog.dto.TagUpsertRequest;
import com.myblog.entity.BlogArticle;
import com.myblog.entity.BlogArticleTag;
import com.myblog.entity.BlogCategory;
import com.myblog.entity.BlogTag;
import com.myblog.mapper.BlogArticleMapper;
import com.myblog.mapper.BlogArticleTagMapper;
import com.myblog.mapper.BlogCategoryMapper;
import com.myblog.mapper.BlogTagMapper;
import com.myblog.vo.CategoryVO;
import com.myblog.vo.TagVO;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class TaxonomyService {

    private final BlogCategoryMapper categoryMapper;
    private final BlogTagMapper tagMapper;
    private final BlogArticleMapper articleMapper;
    private final BlogArticleTagMapper articleTagMapper;

    public List<CategoryVO> listCategories() {
        List<BlogCategory> categories = categoryMapper.selectList(
                new LambdaQueryWrapper<BlogCategory>()
                        .orderByAsc(BlogCategory::getSortOrder)
                        .orderByDesc(BlogCategory::getCreatedAt));
        Map<Long, Long> countMap = toCountMap(categoryMapper.countPublishedArticlesByCategory(), "categoryId");
        return categories.stream()
                .map(c -> new CategoryVO(
                        c.getId(), c.getName(), c.getSlug(), c.getDescription(),
                        c.getSortOrder(), countMap.getOrDefault(c.getId(), 0L), c.getCreatedAt()))
                .toList();
    }

    public CategoryVO createCategory(CategoryUpsertRequest req) {
        BlogCategory cat = new BlogCategory();
        cat.setName(req.name().trim());
        cat.setSlug(SlugUtils.normalizeOrGenerate(req.slug(), req.name()));
        cat.setDescription(req.description());
        cat.setSortOrder(req.sortOrder() == null ? 0 : req.sortOrder());
        categoryMapper.insert(cat);
        return new CategoryVO(cat.getId(), cat.getName(), cat.getSlug(), cat.getDescription(), cat.getSortOrder(), 0, cat.getCreatedAt());
    }

    public CategoryVO updateCategory(Long id, CategoryUpsertRequest req) {
        BlogCategory cat = categoryMapper.selectById(id);
        if (cat == null) throw BizException.notFound("分类不存在");
        cat.setName(req.name().trim());
        cat.setSlug(SlugUtils.normalizeOrGenerate(req.slug(), req.name()));
        cat.setDescription(req.description());
        if (req.sortOrder() != null) cat.setSortOrder(req.sortOrder());
        categoryMapper.updateById(cat);
        return new CategoryVO(cat.getId(), cat.getName(), cat.getSlug(), cat.getDescription(), cat.getSortOrder(), 0, cat.getCreatedAt());
    }

    public void deleteCategory(Long id) {
        Long used = articleMapper.selectCount(new LambdaQueryWrapper<BlogArticle>()
                .eq(BlogArticle::getCategoryId, id)
                .ne(BlogArticle::getStatus, ArticleService.STATUS_TRASH));
        if (used != null && used > 0) {
            throw BizException.conflict("该分类下仍有 " + used + " 篇文章，请先迁移或删除后再移除分类");
        }
        categoryMapper.deleteById(id);
    }

    public List<TagVO> listTags() {
        List<BlogTag> tags = tagMapper.selectList(
                new LambdaQueryWrapper<BlogTag>().orderByDesc(BlogTag::getCreatedAt));
        Map<Long, Long> countMap = toCountMap(tagMapper.countPublishedArticlesByTag(), "tagId");
        return tags.stream()
                .map(t -> new TagVO(
                        t.getId(), t.getName(), t.getSlug(), t.getColor(),
                        countMap.getOrDefault(t.getId(), 0L), t.getCreatedAt()))
                .toList();
    }

    public TagVO createTag(TagUpsertRequest req) {
        BlogTag tag = new BlogTag();
        tag.setName(req.name().trim());
        tag.setSlug(SlugUtils.normalizeOrGenerate(req.slug(), req.name()));
        tag.setColor(req.color() == null || req.color().isBlank() ? "#6366F1" : req.color().trim());
        tagMapper.insert(tag);
        return new TagVO(tag.getId(), tag.getName(), tag.getSlug(), tag.getColor(), 0, tag.getCreatedAt());
    }

    public TagVO updateTag(Long id, TagUpsertRequest req) {
        BlogTag tag = tagMapper.selectById(id);
        if (tag == null) throw BizException.notFound("标签不存在");
        tag.setName(req.name().trim());
        tag.setSlug(SlugUtils.normalizeOrGenerate(req.slug(), req.name()));
        if (req.color() != null && !req.color().isBlank()) tag.setColor(req.color().trim());
        tagMapper.updateById(tag);
        return new TagVO(tag.getId(), tag.getName(), tag.getSlug(), tag.getColor(), 0, tag.getCreatedAt());
    }

    @Transactional
    public void deleteTag(Long id) {
        articleTagMapper.delete(new LambdaQueryWrapper<BlogArticleTag>().eq(BlogArticleTag::getTagId, id));
        tagMapper.deleteById(id);
    }

    private Map<Long, Long> toCountMap(List<Map<String, Object>> rows, String keyName) {
        Map<Long, Long> map = new HashMap<>();
        for (Map<String, Object> row : rows) {
            Object idObj = row.get(keyName);
            if (idObj == null) idObj = row.get(keyName.toLowerCase());
            Object cntObj = row.get("cnt");
            if (idObj instanceof Number idNum && cntObj instanceof Number cntNum) {
                map.put(idNum.longValue(), cntNum.longValue());
            }
        }
        return map;
    }
}
