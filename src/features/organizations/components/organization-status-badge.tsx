import { Badge } from "@/components/ui";

export function OrganizationStatusBadge({
	active,
	inactiveLabel,
}: {
	active: boolean;
	inactiveLabel: string;
}) {
	return (
		<Badge
			variant="outline"
			className={
				active
					? "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950 dark:text-emerald-200"
					: "border-red-300 bg-red-50 text-red-800 dark:border-red-700 dark:bg-red-950 dark:text-red-200"
			}
		>
			{active ? "Active" : inactiveLabel}
		</Badge>
	);
}
