import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { notifyError } from "@/components/shared/notifications";
import { useAuth } from "@/contexts/auth-context";
import type { SaveChange } from "@/lib/api-command";
import { ApiError } from "@/lib/auth-client";
import { useDashboardMutation } from "./use-dashboard-mutation";

export function useDashboardActions() {
	const cache = useQueryClient();
	const { signOut: endSession } = useAuth();
	const { mutateAsync, isPending, reset } = useDashboardMutation();
	const [message, setMessage] = useState("");

	const [noticePaused, setNoticePaused] = useState(false);

	useEffect(() => {
		if (!message || noticePaused) return;

		const timer = window.setTimeout(() => setMessage(""), 8000);

		return () => window.clearTimeout(timer);
	}, [message, noticePaused]);

	const [locked, setLocked] = useState(false);

	const [expired, setExpired] = useState(false);

	async function signOut() {
		setLocked(true);

		setMessage("");

		setNoticePaused(false);

		try {
			await endSession();
			await cache.cancelQueries();
			cache.clear();

			history.replaceState(null, "", "/sign-in");
		} catch {
			notifyError("Session sign-out could not finish. Try again.");

			setLocked(false);
		}
	}

	const change: SaveChange = async (command, done = "Saved.", reportError) => {
		setMessage("");

		setNoticePaused(false);

		try {
			const result = await mutateAsync(command);

			setMessage(
				result?.joinCode
					? `Share this class code: ${result.joinCode}`
					: result?.status === "pending"
						? "Awaiting teacher approval."
						: result?.status === "approved"
							? "You are already enrolled in this class."
							: result?.status === "denied"
								? "Your enrollment request was denied."
								: result?.status === "revoked"
									? "Your enrollment was revoked. Contact your instructor."
									: done,
			);

			return true;
		} catch (e) {
			if (e instanceof ApiError && e.status === 401) {
				setExpired(true);

				return;
			}

			if (
				e instanceof ApiError &&
				e.status === 409 &&
				command.enrollmentDecision
			) {
				notifyError("This enrollment changed. The roster has been refreshed.");
			} else if (
				e instanceof ApiError &&
				e.status === 404 &&
				command.enrollmentDecision
			) {
				notifyError("This enrollment is no longer available.");
			} else {
				const status = e instanceof ApiError ? e.status : undefined;
				const error = e instanceof Error ? e.message : "Unable to save.";
				if (reportError && (status === 400 || status === 409))
					reportError(error, status);
				else notifyError(error);
			}
		} finally {
			reset();
		}
	};

	return {
		busy: isPending,
		change,
		expired,
		locked,
		message,
		setMessage,
		setNoticePaused,
		signOut,
	};
}
