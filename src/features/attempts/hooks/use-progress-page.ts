import { useSyncExternalStore } from "react";
import { pageSizes } from "@/components/shared/offset-page";
import type { AttemptPage } from "../types/attempts";

function subscribe(listener: () => void) {
	window.addEventListener("popstate", listener);
	return () => window.removeEventListener("popstate", listener);
}
export function useProgressPage(): AttemptPage {
	const search = useSyncExternalStore(subscribe, () => location.search);
	const params = new URLSearchParams(search);
	const offset = Number(params.get("offset"));
	return {
		offset:
			Number.isInteger(offset) && offset >= 0 && offset <= 2147483647
				? offset
				: 0,
		limit: pageSizes.find((size) => String(size) === params.get("limit")) ?? 10,
	};
}
export function progressSearch({ offset, limit }: AttemptPage) {
	return `?offset=${offset}&limit=${limit}`;
}
