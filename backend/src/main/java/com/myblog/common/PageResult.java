package com.myblog.common;

import java.util.List;

/**
 * 统一分页结果封装（屏蔽底层 MyBatis-Plus Page 序列化冗余字段）。
 */
public record PageResult<T>(
        List<T> records,
        long total,
        long page,
        long size
) {
    public static <T> PageResult<T> of(List<T> records, long total, long page, long size) {
        return new PageResult<>(records, total, page, size);
    }
}
