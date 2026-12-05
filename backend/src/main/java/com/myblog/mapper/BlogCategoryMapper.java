package com.myblog.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.myblog.entity.BlogCategory;
import org.apache.ibatis.annotations.Select;

import java.util.List;
import java.util.Map;

public interface BlogCategoryMapper extends BaseMapper<BlogCategory> {

    @Select("SELECT category_id AS categoryId, COUNT(*) AS cnt " +
            "FROM blog_article WHERE status = 'PUBLISHED' AND category_id IS NOT NULL " +
            "GROUP BY category_id")
    List<Map<String, Object>> countPublishedArticlesByCategory();
}
