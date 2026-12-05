package com.myblog.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@TableName("blog_message")
public class BlogMessage {
    @TableId(type = IdType.AUTO)
    private Long id;
    private String nickname;
    private String email;
    private String avatar;
    private String content;
    private String ipAddress;
    private String status;
    @TableField(fill = FieldFill.INSERT)
    private LocalDateTime createdAt;
    @TableField(fill = FieldFill.INSERT_UPDATE)
    private LocalDateTime updatedAt;
}
