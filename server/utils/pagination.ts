export interface PaginationParams {
    isPaginated: boolean;
    page: number;
    limit: number;
    skip: number;
}

export interface PaginationMeta {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasMore: boolean;
}

export const parsePagination = (
    query: Record<string, unknown>,
    defaultLimit: number,
    maxLimit = 50,
): PaginationParams => {
    const hasPage = query.page !== undefined && query.page !== "";
    const hasLimit = query.limit !== undefined && query.limit !== "";
    const isPaginated = hasPage || hasLimit;

    const rawPage = Number(query.page);
    const rawLimit = Number(query.limit);

    const page = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1;
    const limit = Number.isInteger(rawLimit) && rawLimit >= 1
        ? Math.min(rawLimit, maxLimit)
        : defaultLimit;

    return {
        isPaginated,
        page,
        limit,
        skip: (page - 1) * limit,
    };
};

export const buildPaginationMeta = (
    page: number,
    limit: number,
    total: number,
): PaginationMeta => {
    const totalPages = Math.max(1, Math.ceil(total / limit));
    return {
        page,
        limit,
        total,
        totalPages,
        hasMore: page < totalPages,
    };
};
