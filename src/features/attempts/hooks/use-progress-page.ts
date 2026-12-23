import { useSyncExternalStore } from "react";
import { type AttemptPage, progressPageSchema } from "../types/attempts";

function subscribe(listener: () => void) {
	window.addEventListener("popstate", listener);
	return () => window.removeEventListener("popstate", listener);
}
export function useProgressPage() {
	const search = useSyncExternalStore(
		subscribe,
		() => location.search,
		() => null,
	);
	if (search === null) return null;
	const params = new URLSearchParams(search);
	return progressPageSchema.safeParse({
		offset: params.get("offset") ?? undefined,
		limit: params.get("limit") ?? undefined,
	});
}

export function progressSearch({ offset, limit }: AttemptPage) {
	return `?offset=${offset}&limit=${limit}`;
}
