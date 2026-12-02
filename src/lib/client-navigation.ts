import { useSyncExternalStore } from "react";

function subscribe(listener: () => void) {
	window.addEventListener("popstate", listener);
	return () => window.removeEventListener("popstate", listener);
}

export function usePathname() {
	return useSyncExternalStore(subscribe, () => location.pathname);
}

export function navigate(path: string) {
	if (location.pathname === path) return;
	history.pushState(null, "", path);
	window.dispatchEvent(new PopStateEvent("popstate"));
}
