import { useErrorToast } from "@/components/shared/notifications";
import { Button } from "@/components/ui";

export function LoadError({
	message,
	onRetry,
	inline = false,
}: {
	message: string;
	onRetry: () => void;
	inline?: boolean;
}) {
	useErrorToast(message);
	return (
		<div className="load-error">
			{inline && <p role="alert">{message}</p>}
			<Button type="button" variant="outline" onClick={onRetry}>
				Retry
			</Button>
		</div>
	);
}
