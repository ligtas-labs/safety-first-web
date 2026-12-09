import { Avatar, AvatarFallback } from "@ui-sdk/react/avatar";

export function AccountAvatar({
	name,
	size,
}: {
	name: string;
	size: "small" | "large";
}) {
	const initials =
		name
			.trim()
			.split(/\s+/)
			.slice(0, 2)
			.map((word) => word[0])
			.join("")
			.toUpperCase() || "SF";
	return (
		<Avatar
			aria-hidden="true"
			className={
				size === "large"
					? "grid size-14 shrink-0 place-items-center rounded-full border-2 border-sidebar-border bg-secondary text-lg font-bold text-secondary-foreground"
					: "grid size-11 shrink-0 place-items-center rounded-full border-2 border-sidebar-border bg-secondary text-sm font-bold text-secondary-foreground"
			}
		>
			<AvatarFallback>{initials}</AvatarFallback>
		</Avatar>
	);
}
