package com.myblog.vo;

public record LikeResultVO(
        boolean liked,
        long likesCount
) {
}
