package com.myblog.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.Data;

import java.time.LocalDateTime;

/**
 * 文章表实体（显式使用 status = DRAFT / PUBLISHED / TRASH，彻底规避 @TableLogic 回收站查询冲突）。
 */
@Data
@TableName("blog_article")
public class BlogArticle {
    @TableId(type = IdType.AUTO)
    private Long id;
    private Long authorId;
    private Long categoryId;
    private String title;
    private String slug;
    private String summary;
    private String contentMd;
    private String coverUrl;
    private String status;
    private Boolean isPinned;
    private Long viewsCount;
    private Long likesCount;
    private Integer wordCount;
    private LocalDateTime publishedAt;
    private LocalDateTime deletedAt;
    @TableField(fill = FieldFill.INSERT)
    private LocalDateTime createdAt;
    @TableField(fill = FieldFill.INSERT_UPDATE)
    private LocalDateTime updatedAt;
}
