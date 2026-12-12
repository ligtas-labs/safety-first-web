import { useEffect, useState } from "react";
import { notifyError } from "@/components/shared/notifications";
import { ApiError } from "@/lib/auth-client";
import {
	getInvitationPreview,
	type InvitationPreview,
} from "../api/organizations-api";

const validToken = /^[a-f0-9]{64}$/i;

type PreviewState = { token: string; attempt: number } & (
	| { invitation: InvitationPreview }
	| { unavailable: boolean }
);

export function useInvitationPreview(token: string) {
	const [preview, setPreview] = useState<PreviewState>();
	const [attempt, setAttempt] = useState(0);

	const valid = validToken.test(token);

	useEffect(() => {
		if (!valid) return;
		const controller = new AbortController();
		void getInvitationPreview(token, controller.signal).then(
			(invitation) => {
				if (!controller.signal.aborted)
					setPreview({ token, attempt, invitation });
			},
			(error: unknown) => {
				if (controller.signal.aborted) return;
				const unavailable =
					error instanceof ApiError && [400, 404].includes(error.status);
				setPreview({ token, attempt, unavailable });
				if (!unavailable)
					notifyError(
						error instanceof Error ? error : "Could not load the invitation.",
					);
			},
		);
		return () => controller.abort();
	}, [token, valid, attempt]);

	const current =
		preview?.token === token && preview.attempt === attempt
			? preview
			: undefined;
	return { valid, current, retry: () => setAttempt((count) => count + 1) };
}
