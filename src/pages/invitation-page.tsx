import { useEffect, useState } from "react";
import { LoadingState } from "@/components/shared/loading";
import { notify, notifyError } from "@/components/shared/notifications";
import { Button, Input } from "@/components/ui";
import { useAuth } from "@/contexts/auth-context";
import { SignIn } from "@/features/auth";
import {
	acceptInvitation,
	getInvitationPreview,
	type InvitationPreview,
} from "@/features/organizations/api/organizations-api";
import { AuthLayout } from "@/layouts/auth-layout";
import { ApiError } from "@/lib/auth-client";
import { navigate } from "@/lib/client-navigation";

const validToken = /^[a-f0-9]{64}$/i;

type PreviewState = { token: string; attempt: number } & (
	| { invitation: InvitationPreview }
	| { unavailable: boolean }
);

export function InvitationPage() {
	const { user, signOut } = useAuth();
	const token = new URLSearchParams(location.hash.slice(1)).get("token") ?? "";
	const [preview, setPreview] = useState<PreviewState>();
	const [attempt, setAttempt] = useState(0);
	const [busy, setBusy] = useState(false);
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
	if (valid && !current) {
		return <LoadingState layout="brand" message="Checking your invitation…" />;
	}

	if (!valid || !current || "unavailable" in current) {
		const unavailable =
			!valid || !current || ("unavailable" in current && current.unavailable);
		return (
			<AuthLayout>
				<div className="auth-screen auth-invitation">
					<h1>
						{unavailable
							? "Invitation unavailable"
							: "Could not load the invitation"}
					</h1>
					{unavailable ? (
						<p className="auth-description">
							Ask your school for a new invitation.
						</p>
					) : (
						<Button
							onClick={() => {
								setPreview(undefined);
								setAttempt((count) => count + 1);
							}}
						>
							Retry
						</Button>
					)}
				</div>
			</AuthLayout>
		);
	}

	const { invitation } = current;
	const matchingAccount =
		user?.email?.toLowerCase() === invitation.email.toLowerCase();
	if (!user || (matchingAccount && !user.emailVerified)) {
		return (
			<SignIn
				key={token}
				invitation={invitation}
				initialMode={
					user ? "verify" : invitation.accepted ? "signin" : "signup"
				}
			/>
		);
	}

	async function continueInvitation() {
		setBusy(true);
		try {
			if (!matchingAccount) {
				await signOut();
				return;
			}
			await acceptInvitation(token).run();
			notify("Invitation accepted.");
			navigate("/courses", { replace: true });
		} catch (error) {
			notifyError(
				error instanceof Error
					? error
					: "Could not continue with the invitation.",
			);
		} finally {
			setBusy(false);
		}
	}

	return (
		<AuthLayout>
			<div className="auth-screen auth-invitation">
				<h1>You’re invited</h1>
				<p className="auth-description">
					{matchingAccount
						? `Join ${invitation.organizationName} as a ${invitation.role}.`
						: "Sign out and use the email address that received this invitation."}
				</p>
				<form
					onSubmit={(event) => {
						event.preventDefault();
						if (!busy) void continueInvitation();
					}}
				>
					<div className="grid gap-2">
						<label htmlFor="invited-email">Invited email</label>
						<Input
							id="invited-email"
							type="email"
							value={invitation.email}
							readOnly
						/>
					</div>
					<Button className="auth-submit" type="submit" disabled={busy}>
						{matchingAccount ? "Accept invitation" : "Use the invited account"}
					</Button>
				</form>
			</div>
		</AuthLayout>
	);
}
