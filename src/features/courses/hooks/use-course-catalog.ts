import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { api } from "@/lib/auth-client";
import type { Course } from "../types/courses-types";

type CatalogItem = Course & { activeClassCount: number };
type CatalogPage = {
	items: CatalogItem[];
	total: number;
	offset: number;
	limit: number;
};

export type CourseSort = "title" | "code" | "classes";

export function useCourseCatalog(enabled: boolean) {
	const [filters, setFilters] = useState({
		search: "",
		activity: "all",
		unpublished: false,
		sort: "title" as CourseSort,
		direction: "asc",
	});
	const [page, setPage] = useState({ offset: 0, limit: 10 });
	const { offset, limit } = page;
	const params = new URLSearchParams({
		offset: String(offset),
		limit: String(limit),
	});
	if (filters.unpublished) params.set("unpublished", "true");
	if (filters.search) params.set("search", filters.search);
	if (filters.activity !== "all") params.set("activity", filters.activity);
	if (filters.sort !== "title" || filters.direction !== "asc") {
		params.set("sort", filters.sort);
		params.set("direction", filters.direction);
	}
	const query = useQuery({
		queryKey: ["courseCatalog", params.toString()],
		queryFn: () => api<CatalogPage>(`courses/catalog?${params.toString()}`),
		placeholderData: keepPreviousData,
		enabled,
	});
	const total = query.data?.total;
	useEffect(() => {
		if (
			query.isPlaceholderData ||
			total === undefined ||
			offset === 0 ||
			offset < total
		)
			return;
		setPage({
			offset: Math.max(0, Math.ceil(total / limit) - 1) * limit,
			limit,
		});
	}, [limit, offset, query.isPlaceholderData, total]);
	function updateFilters(changes: Partial<typeof filters>) {
		setFilters((previous) => ({ ...previous, ...changes }));
		setPage((previous) => ({ ...previous, offset: 0 }));
	}
	return { query, offset, setPage, filters, updateFilters };
}
