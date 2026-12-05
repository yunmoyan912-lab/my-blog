package com.myblog.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.myblog.entity.BlogArticle;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;
import org.apache.ibatis.annotations.Update;

public interface BlogArticleMapper extends BaseMapper<BlogArticle> {

    @Update("UPDATE blog_article SET views_count = views_count + #{delta} WHERE id = #{articleId}")
    int incrementViews(@Param("articleId") Long articleId, @Param("delta") long delta);

    @Update("UPDATE blog_article SET likes_count = GREATEST(0, likes_count + #{delta}) WHERE id = #{articleId}")
    int incrementLikes(@Param("articleId") Long articleId, @Param("delta") long delta);

    @Select("SELECT COALESCE(SUM(views_count), 0) FROM blog_article WHERE status = 'PUBLISHED'")
    long sumPublishedViews();

    @Select("SELECT COALESCE(SUM(likes_count), 0) FROM blog_article WHERE status = 'PUBLISHED'")
    long sumPublishedLikes();
}
