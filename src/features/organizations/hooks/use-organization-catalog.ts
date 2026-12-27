import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import type { OffsetPage as CatalogPage } from "@/components/shared/offset-page";
import {
	type CatalogSort,
	nextSortDirection,
} from "@/components/shared/record-table";
import { useAuth } from "@/contexts/auth-context";
import { useOffsetPage, usePageBounds } from "@/hooks/use-offset-page";
import { api } from "@/lib/auth-client";
import { listFreshnessMs } from "@/lib/query-policy";

export function useOrganizationCatalog<T>(key: string, path: string) {
	const subject = useAuth().user?.id;
	const { page, setPage, resetPage } = useOffsetPage();
	const [sort, setSort] = useState<CatalogSort>({
		key: "name",
		direction: "asc",
	});
	const [filters, setFilters] = useState<Record<string, string>>({});
	const params = new URLSearchParams({
		offset: String(page.offset),
		limit: String(page.limit),
	});
	for (const [name, value] of Object.entries(filters)) {
		if (value) params.set(name, value);
	}
	if (sort.key !== "name" || sort.direction !== "asc") {
		params.set("sort", sort.key);
		params.set("direction", sort.direction);
	}
	const query = useQuery({
		queryKey: [key, subject, params.toString()],
		queryFn: ({ signal }) =>
			api<CatalogPage<T>>(`${path}?${params}`, "GET", undefined, signal),
		placeholderData: keepPreviousData,
		staleTime: listFreshnessMs,
	});
	usePageBounds(page, setPage, query);

	function setFilter(name: string, value: string) {
		setFilters((previous) => ({ ...previous, [name]: value }));
		resetPage();
	}

	function sortBy(key: string, direction?: CatalogSort["direction"]) {
		setSort((current) => ({
			key,
			direction: direction ?? nextSortDirection(current, key),
		}));
		resetPage();
	}
	return { query, setPage, filters, setFilter, sort, sortBy };
}
