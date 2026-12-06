export function catalogFixture(
	path: string,
	courses: { id: string; title: string; code?: string }[],
) {
	const params = new URLSearchParams(path.split("?")[1]);
	const offset = Number(params.get("offset"));
	const limit = Number(params.get("limit"));
	return {
		items: courses
			.slice(offset, offset + limit)
			.map((course) => ({ ...course, activeClassCount: 0 })),
		total: courses.length,
		offset,
		limit,
	};
}
