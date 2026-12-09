import { LoadingState } from "@/components/shared/loading";
import { Button } from "@/components/ui";
import { useAuth } from "@/contexts/auth-context";
import { SignIn } from "@/features/auth";
import { AuthLayout } from "@/layouts/auth-layout";
import { useMobileAuthorization } from "../hooks/use-mobile-authorization";

export function MobileAuthorization() {
	const session = useAuth();
	const query = location.search.slice(1);
	const consent = location.pathname === "/mobile/consent";
	const { error, busy, send, switchAccount } = useMobileAuthorization(
		consent,
		query,
	);
	if (!query) return <p role="alert">Start sign-in from the Android app.</p>;
	if (session.isInitializing && !session.user)
		return <LoadingState layout="brand" message="Checking session…" />;
	if (!session.user)
		return (
			<SignIn
				oauthQuery={query}
				onVerified={() => location.reload()}
				onOAuthSignedIn={() => location.reload()}
			/>
		);

	return (
		<AuthLayout>
			<div className="auth-authorization">
				<h1>Continue to Safety First</h1>
				<p className="auth-description">
					You’re signed in as {session.user.email}.
				</p>
				{consent && (
					<p>
						Allow the Android app to use your name and email and keep you signed
						in.
					</p>
				)}
				<div className="auth-authorization-actions">
					<Button
						className="auth-submit"
						type="button"
						disabled={busy}
						onClick={() => send(true)}
					>
						{busy ? "Please wait…" : "Continue to app"}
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
