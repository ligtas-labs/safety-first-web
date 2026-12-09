export function EmptyState({
	title,
	description,
}: {
	title: string;
	description?: string;
}) {
	return (
		<div className="empty-state" aria-live="polite">
			<p className="empty-state-title">{title}</p>
			{description && <p>{description}</p>}
		</div>
	);
}
