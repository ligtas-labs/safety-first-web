import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import {
	createOffsetPage,
	lastPageOffset,
} from "@/components/shared/offset-page";
import type { CatalogSort } from "@/components/shared/record-table";
import { useAuth } from "@/contexts/auth-context";
import { api } from "@/lib/auth-client";

export type CatalogPage<T> = {
	items: T[];
	offset: number;
	limit: number;
	total: number;
};

export function useOrganizationCatalog<T>(key: string, path: string) {
	const subject = useAuth().user?.id;
	const [page, setPage] = useState(createOffsetPage());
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
	});
	const total = query.data?.total;
	const { limit, offset } = page;
	useEffect(() => {
		if (
			query.isPlaceholderData ||
			total === undefined ||
			offset === 0 ||
			offset < total
		)
			return;
		setPage({
			offset: lastPageOffset(total, limit),
			limit,
		});
	}, [limit, offset, query.isPlaceholderData, total]);

	function setFilter(name: string, value: string) {
		setFilters((previous) => ({ ...previous, [name]: value }));
		setPage((previous) => ({ ...previous, offset: 0 }));
	}

	function sortBy(key: string, direction?: CatalogSort["direction"]) {
		setSort((current) => ({
			key,
			direction:
				direction ??
				(current.key === key && current.direction === "asc" ? "desc" : "asc"),
		}));
		setPage((current) => ({ ...current, offset: 0 }));
	}
	return { query, setPage, filters, setFilter, sort, sortBy };
}
