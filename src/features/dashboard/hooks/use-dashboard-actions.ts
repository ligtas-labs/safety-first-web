import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import type { ClassRow } from "@/features/classes/types/classes-types";
import { ApiError, api, auth } from "@/lib/auth-client";

export function useDashboardActions() {
	const cache = useQueryClient();
	const [message, setMessage] = useState("");

	const [noticePaused, setNoticePaused] = useState(false);

	useEffect(() => {
		if (!message || noticePaused) return;

		const timer = window.setTimeout(() => setMessage(""), 8000);

		return () => window.clearTimeout(timer);
	}, [message, noticePaused]);

	const [busy, setBusy] = useState(false);

	const [locked, setLocked] = useState(false);

	const [expired, setExpired] = useState(false);

	async function signOut() {
		setLocked(true);

		setMessage("");

		setNoticePaused(false);

		try {
			const result = await auth?.signOut();

			if (result?.error) throw new Error();

			await cache.cancelQueries();

			cache.clear();

			history.replaceState(null, "", "/sign-in");
		} catch {
			setMessage("Session sign-out could not finish. Try again.");

			setLocked(false);
		}
	}

	async function change(
		path: string,
		body: unknown,

		method = "POST",

		done = "Saved.",
		reportError: (message: string, status?: number) => void = setMessage,
		refresh?: () => Promise<unknown>,
	) {
		setBusy(true);

		setMessage("");

		setNoticePaused(false);

		try {
			const result = await api<
				| {
						id?: string;

						joinCode?: string;

						codeExpiresAt?: string | null;

						status?: string;
				  }
				| undefined
			>(path, method, body);

			if (result?.id && result.joinCode) {
				const { id, joinCode, codeExpiresAt } = result;

				cache.setQueryData<ClassRow[]>(["classes"], (current) =>
					current?.map((row) =>
						row.id === id ? { ...row, joinCode, codeExpiresAt } : row,
					),
				);
			}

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

			await (refresh ? refresh() : cache.invalidateQueries());

			return true;
		} catch (e) {
			if (e instanceof ApiError && e.status === 401) {
				setExpired(true);

				return;
			}

			if (
				e instanceof ApiError &&
				e.status === 409 &&
				path.includes("/enrollments/")
			) {
				await cache.invalidateQueries({ queryKey: ["classes"] });

				reportError("This enrollment changed. The roster has been refreshed.");
			} else if (
				e instanceof ApiError &&
				e.status === 404 &&
				path.includes("/enrollments/")
			) {
				await cache.invalidateQueries({ queryKey: ["classes"] });

				reportError("This enrollment is no longer available.");
			} else {
				reportError(
					e instanceof Error ? e.message : "Unable to save.",

					e instanceof ApiError ? e.status : undefined,
				);
			}
		} finally {
			setBusy(false);
		}
	}

	return {
		busy,
		change,
		expired,
		locked,
		message,
		setMessage,
		setNoticePaused,
		signOut,
	};
}
