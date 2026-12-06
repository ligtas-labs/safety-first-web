export type SaveDashboardChange = (
	path: string,
	body: unknown,
	method?: string,
	done?: string,
	reportError?: (message: string, status?: number) => void,
) => Promise<true | undefined>;
