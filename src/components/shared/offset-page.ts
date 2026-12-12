export const pageSizes = [10, 25, 50] as const;

export type OffsetPage<T> = {
	items: T[];
	total: number;
	offset: number;
	limit: number;
};

export function createOffsetPage(limit: number = pageSizes[0], offset = 0) {
	return { offset, limit };
}

export function lastPageOffset(total: number, limit: number) {
	return Math.max(0, Math.ceil(total / limit) - 1) * limit;
}
