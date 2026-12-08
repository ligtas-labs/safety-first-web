import { QueryProvider } from "@/contexts/query-provider";
import { Dashboard } from "@/features/dashboard";

export default function DashboardPage({
	name,
	email,
}: {
	name: string;
	email: string;
}) {
	return (
		<QueryProvider>
			<Dashboard name={name} email={email} />
		</QueryProvider>
	);
}
