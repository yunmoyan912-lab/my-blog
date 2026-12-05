package com.myblog.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.myblog.entity.BlogTag;
import org.apache.ibatis.annotations.Select;

import java.util.List;
import java.util.Map;

public interface BlogTagMapper extends BaseMapper<BlogTag> {

    @Select("SELECT at.tag_id AS tagId, COUNT(*) AS cnt " +
            "FROM blog_article_tag at " +
            "INNER JOIN blog_article a ON a.id = at.article_id " +
            "WHERE a.status = 'PUBLISHED' " +
            "GROUP BY at.tag_id")
    List<Map<String, Object>> countPublishedArticlesByTag();
}
