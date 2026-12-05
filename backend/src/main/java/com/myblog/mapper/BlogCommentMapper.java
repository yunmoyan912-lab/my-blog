package com.myblog.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.myblog.entity.BlogComment;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Update;

public interface BlogCommentMapper extends BaseMapper<BlogComment> {

    @Update("UPDATE blog_comment SET likes_count = GREATEST(0, likes_count + #{delta}) WHERE id = #{commentId}")
    int incrementLikes(@Param("commentId") Long commentId, @Param("delta") long delta);
}
