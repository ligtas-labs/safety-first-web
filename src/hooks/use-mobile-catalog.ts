import { useSyncExternalStore } from "react";

const mobileQuery = "(width < 64rem)";

function subscribe(update: () => void) {
	const viewport = window.matchMedia?.(mobileQuery);
	viewport?.addEventListener("change", update);
	return () => viewport?.removeEventListener("change", update);
}

export function useMobileCatalog() {
	return useSyncExternalStore(
		subscribe,
		() => window.matchMedia?.(mobileQuery).matches ?? false,
		() => false,
	);
}
