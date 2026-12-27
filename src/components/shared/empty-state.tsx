import { Inbox, type LucideIcon } from "lucide-react";

export function EmptyState({
	title,
	description,
	icon: Icon = Inbox,
}: {
	title: string;
	description?: string;
	icon?: LucideIcon;
}) {
	return (
		<div className="empty-state" aria-live="polite">
			<span className="mb-1 grid size-10 place-items-center rounded-full bg-background text-muted-foreground">
				<Icon size={20} aria-hidden="true" />
			</span>
			<p className="empty-state-title">{title}</p>
			{description && <p>{description}</p>}
		</div>
	);
}
