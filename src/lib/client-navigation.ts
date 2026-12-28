export function navigate(path: string, { replace = false } = {}) {
	if (location.pathname + location.search + location.hash === path) return;
	if (replace) history.replaceState(null, "", path);
	else history.pushState(null, "", path);
	window.dispatchEvent(new PopStateEvent("popstate"));
}
