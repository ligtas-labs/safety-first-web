import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useAuth } from "@/contexts/auth-context";
import { useOffsetPage, usePageBounds } from "@/hooks/use-offset-page";
import { listFreshnessMs } from "@/lib/query-policy";
import { getCourseCatalog } from "../api/courses-api";

export type CourseSort = "title" | "code" | "classes";

export function useCourseCatalog(enabled: boolean) {
	const [filters, setFilters] = useState({
		search: "",
		activity: "all",
		unpublished: false,
		sort: "title" as CourseSort,
		direction: "asc",
	});
	const { page, setPage, resetPage } = useOffsetPage();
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
	const accountId = useAuth().user?.id;
	const query = useQuery({
		queryKey: accountId
			? ["courseCatalog", accountId, params.toString()]
			: ["courseCatalog", params.toString()],
		queryFn: () => getCourseCatalog(params.toString()),
		placeholderData: keepPreviousData,
		staleTime: listFreshnessMs,
		enabled,
	});
	usePageBounds(page, setPage, query);
	function updateFilters(changes: Partial<typeof filters>) {
		setFilters((previous) => ({ ...previous, ...changes }));
		resetPage();
	}
	return { query, offset, setPage, filters, updateFilters };
}
