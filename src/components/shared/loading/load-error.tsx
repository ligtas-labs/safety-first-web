import { useErrorToast } from "@/components/shared/notifications";
import { Button } from "@/components/ui";

export function LoadError({
	message,
	onRetry,
}: {
	message: string;
	onRetry: () => void;
}) {
	useErrorToast(message);
	return (
		<div className="load-error">
			<Button type="button" variant="outline" onClick={onRetry}>
				Retry
			</Button>
		</div>
	);
}
