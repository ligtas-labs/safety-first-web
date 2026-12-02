import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { lazy, Suspense, useState } from "react";
import { LoadingState } from "@/components/shared/loading";

const Dashboard = lazy(() =>
	import("@/features/dashboard").then(({ Dashboard }) => ({
		default: Dashboard,
	})),
);

export function DashboardPage({
	name,
	email,
}: {
	name: string;
	email: string;
}) {
	const [client] = useState(
		() => new QueryClient({ defaultOptions: { queries: { retry: false } } }),
	);
	return (
		<QueryClientProvider client={client}>
			<Suspense fallback={<LoadingState message="Loading dashboard…" />}>
				<Dashboard name={name} email={email} />
			</Suspense>
		</QueryClientProvider>
	);
}
