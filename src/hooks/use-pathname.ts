import { useSyncExternalStore } from "react";

function subscribe(listener: () => void) {
	window.addEventListener("popstate", listener);
	return () => window.removeEventListener("popstate", listener);
}

export function usePathname() {
	return useSyncExternalStore(subscribe, () => location.pathname);
}
