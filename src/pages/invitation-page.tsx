import { useState } from "react";
import { LoadingState } from "@/components/shared/loading";
import { notify, notifyError } from "@/components/shared/notifications";
import { Button, Input } from "@/components/ui";
import { useAuth } from "@/contexts/auth-context";
import { SignIn } from "@/features/auth";
import { acceptInvitation } from "@/features/organizations/api/organizations-api";
import { useInvitationPreview } from "@/features/organizations/hooks/use-invitation-preview";
import { AuthLayout } from "@/layouts/auth-layout";
import { navigate } from "@/lib/client-navigation";

export function InvitationPage() {
	const { user, signOut } = useAuth();
	const token = new URLSearchParams(location.hash.slice(1)).get("token") ?? "";
	const [busy, setBusy] = useState(false);
	const { valid, current, retry } = useInvitationPreview(token);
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
						<Button onClick={retry}>Retry</Button>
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
