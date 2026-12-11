export function createOffsetPage(limit = 10, offset = 0) {
	return { offset, limit };
}

export function lastPageOffset(total: number, limit: number) {
	return Math.max(0, Math.ceil(total / limit) - 1) * limit;
}
