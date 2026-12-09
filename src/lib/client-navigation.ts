export function navigate(path: string) {
	if (location.pathname === path) return;
	history.pushState(null, "", path);
	window.dispatchEvent(new PopStateEvent("popstate"));
}
