import { useState } from "react";
import { useAuth } from "@/components/auth";
import { LoadingState } from "@/components/loading";
import { AuthLayout, SignIn } from "@/components/sign-in";
import { Button } from "@/components/ui";
import { auth, navigateOAuth } from "@/lib/auth-client";

export function MobileAuthorization() {
	if (!auth) throw new Error("Missing auth configuration");
	const session = useAuth();
	const query = location.search.slice(1);
	const params = new URLSearchParams(query);
	const consent = location.pathname === "/mobile/consent";
	const [error, setError] = useState("");
	const [busy, setBusy] = useState(false);
	if (!query) return <p role="alert">Start sign-in from the Android app.</p>;
	if (session.isInitializing && !session.data?.user)
		return <LoadingState message="Checking session…" />;
	if (!session.data?.user)
		return (
			<SignIn
				oauthQuery={query}
				onVerified={() => location.reload()}
				onOAuthSignedIn={() => location.reload()}
			/>
		);
	async function send(accept: boolean) {
		if (!auth) return;
		setBusy(true);
		setError("");
		try {
			const result = await auth.$fetch<{ url: string }>(
				consent ? "/oauth2/consent" : "/oauth2/continue",
				{
					method: "POST",
					body: consent
						? { accept, oauth_query: query }
						: { selected: true, oauth_query: query },
				},
			);
			if (result.error || !result.data?.url)
				throw new Error("The sign-in request expired. Start again on Android.");
			navigateOAuth(result.data.url);
		} catch (e) {
			setError(e instanceof Error ? e.message : "Unable to continue.");
			setBusy(false);
		}
	}
	async function switchAccount() {
		setBusy(true);
		try {
			const result = await auth?.signOut();
			if (!result || result.error)
				throw new Error("Could not sign out. Please retry.");
		} catch {
			setError("Could not sign out. Please retry.");
			setBusy(false);
		}
	}
	return (
		<AuthLayout>
			<div className="auth-authorization">
				<h1>
					{consent
						? "Authorize Safety First Android"
						: "Continue to Safety First Android"}
				</h1>
				<p className="auth-description">
					Signed in as {session.data.user.email}.
				</p>
				{consent && (
					<>
						<p>Requested permissions: {params.get("scope")}</p>
						<p>Service: {params.get("resource")}</p>
						<p>Return address: {params.get("redirect_uri")}</p>
					</>
				)}
				<div className="auth-authorization-actions">
					<Button
						className="auth-submit"
						type="button"
						disabled={busy}
						onClick={() => send(true)}
					>
						{consent ? "Allow and return to app" : "Continue"}
					</Button>
					{consent && (
						<Button
							variant="outline"
							type="button"
							disabled={busy}
							onClick={() => send(false)}
						>
							Decline
						</Button>
					)}
					{!consent && (
						<Button
							variant="outline"
							type="button"
							disabled={busy}
							onClick={switchAccount}
						>
							Use a different account
						</Button>
					)}
				</div>
				{error && (
					<p className="auth-message" data-error role="alert">
						{error}
					</p>
				)}
			</div>
		</AuthLayout>
	);
}
