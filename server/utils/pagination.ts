export interface PaginationParams {
    isPaginated: boolean;
    page: number;
    limit: number;
    skip: number;
}

export interface PaginationMeta {
    currentPage: number;
    perPage: number;
    currentCount: number;
    totalItems: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
    nextPage: number | null;
    prevPage: number | null;
}

export const parsePagination = (
    query: Record<string, unknown>,
    defaultLimit: number,
    maxLimit = 50,
    paginateByDefault = true,
): PaginationParams => {
    const hasPage = query.page !== undefined && query.page !== "";
    const hasLimit = query.limit !== undefined && query.limit !== "";
    const allRequested = query.all === "true" || query.paginate === "false";
    const isPaginated = !allRequested && (paginateByDefault || hasPage || hasLimit);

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
    currentCount?: number,
): PaginationMeta => {
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const hasNextPage = page < totalPages;
    const hasPrevPage = page > 1;
    const resolvedCurrentCount =
        currentCount ?? Math.max(0, Math.min(limit, total - (page - 1) * limit));

    return {
        currentPage: page,
        perPage: limit,
        currentCount: resolvedCurrentCount,
        totalItems: total,
        totalPages,
        hasNextPage,
        hasPrevPage,
        nextPage: hasNextPage ? page + 1 : null,
        prevPage: hasPrevPage ? page - 1 : null,
    };
};
