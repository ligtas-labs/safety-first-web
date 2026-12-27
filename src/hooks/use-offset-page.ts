import { useEffect, useState } from "react";
import {
	createOffsetPage,
	lastPageOffset,
	pageSizes,
} from "@/components/shared/offset-page";

export function useOffsetPage() {
	const [page, setPage] = useState(createOffsetPage);
	function resetPage() {
		setPage((previous) =>
			previous.offset ? createOffsetPage(previous.limit) : previous,
		);
	}
	return { page, setPage, resetPage };
}

export function usePageBounds(
	{ offset, limit }: ReturnType<typeof createOffsetPage>,
	setPage: (page: ReturnType<typeof createOffsetPage>) => void,
	{
		data,
		isPlaceholderData,
	}: { data?: { total: number }; isPlaceholderData: boolean },
) {
	const total = data?.total;
	useEffect(() => {
		if (isPlaceholderData || total === undefined || !offset || offset < total)
			return;
		setPage(createOffsetPage(limit, lastPageOffset(total, limit)));
	}, [limit, offset, isPlaceholderData, total, setPage]);
}

export function usePagedRows<T>(rows: readonly T[] | undefined) {
	const { page, setPage, resetPage } = useOffsetPage();
	const total = rows?.length ?? 0;
	const { limit } = page;
	const offset = Math.min(page.offset, lastPageOffset(total, limit));
	const items = rows?.slice(offset, offset + limit) ?? [];
	return {
		items,
		resetPage,
		showPagination: total > pageSizes[0],
		pagination: {
			limit,
			offset,
			total,
			visible: items.length,
			pending: false,
			onChange: setPage,
		},
	};
}
