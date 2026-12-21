import { useEffect } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { LoadError } from "@/components/shared/loading/load-error";
import { useAuth } from "@/contexts/auth-context";
import { ApiError } from "@/lib/auth-client";
export function AttemptError({
	error,
	retry,
}: {
	error: Error;
	retry: () => void;
}) {
	const { expireSession } = useAuth();
	const status = error instanceof ApiError ? error.status : undefined;
	useEffect(() => {
		if (status === 401) expireSession();
	}, [expireSession, status]);
	if (status === 401) return <p role="status">Returning to sign-in…</p>;
	if (status === 403 || status === 404)
		return (
			<EmptyState
				title="Attempt unavailable"
				description="This practice record is unavailable for your account."
			/>
		);
	const message = "Could not load practice records.";
	return (
		<div>
			<p>{message}</p>
			<LoadError message={message} onRetry={retry} />
		</div>
	);
}
