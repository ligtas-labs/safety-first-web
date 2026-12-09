import { Button } from "@/components/ui";

export function LoadError({
	message,
	onRetry,
}: {
	message: string;
	onRetry: () => void;
}) {
	return (
		<div className="load-error">
			<p role="alert">{message}</p>
			<Button type="button" variant="outline" onClick={onRetry}>
				Retry
			</Button>
		</div>
	);
}
