package com.myblog.vo;

import java.time.LocalDateTime;
import java.util.List;

public record CommentVO(
        Long id,
        Long articleId,
        String articleTitle,
        Long parentId,
        Long replyToId,
        String replyToNickname,
        String nickname,
        String email,
        String avatar,
        String content,
        long likesCount,
        String status,
        LocalDateTime createdAt,
        List<CommentVO> replies
) {
}
