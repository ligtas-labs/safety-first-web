import { useEffect } from "react";
import { LoadingState } from "@/components/shared/loading";
import { AuthProvider, useAuth } from "@/features/auth";
import { usePathname } from "@/hooks/use-pathname";
import { auth } from "@/lib/auth-client";
import {
	DashboardPage,
	MobileAuthorizationPage,
	MobileCallbackPage,
	RecoverPasswordPage,
	ResetPasswordPage,
	SignInPage,
} from "@/pages";
import "./App.css";

function Session({ path }: { path: string }) {
	const session = useAuth();
	const expired = path === "/sign-in" && history.state?.sessionExpired === true;
	useEffect(() => {
		if (
			expired ||
			path.startsWith("/mobile/") ||
			["/reset-password", "/forgot-password", "/recover", "/invite"].includes(
				path,
			)
		)
			return;
		if (session.data?.user && ["/", "/sign-in", "/sign-up"].includes(path))
			history.replaceState(null, "", "/dashboard");
		if (
			!session.data?.user &&
			!session.isPending &&
			!["/", "/sign-in", "/sign-up"].includes(path)
		)
			history.replaceState(null, "", "/sign-in");
	}, [expired, path, session.data?.user, session.isPending]);
	if (["/mobile/login", "/mobile/consent"].includes(path))
		return <MobileAuthorizationPage />;
	if (path === "/reset-password") return <ResetPasswordPage />;
	if (["/recover", "/forgot-password"].includes(path))
		return <RecoverPasswordPage />;
	if (session.isInitializing && !session.data?.user)
		return <LoadingState layout="brand" message="Checking your session…" />;
	if (expired || !session.data?.user) {
		return (
			<SignInPage key={path} signup={path === "/sign-up"} expired={expired} />
		);
	}

	return (
		<DashboardPage
			key={session.data.user.id}
			name={session.data.user.name}
			email={session.data.user.email}
		/>
	);
}
export default function App() {
	const path = usePathname();
	return (
		<main className="app-shell">
			{path === "/mobile/callback" ? (
				<MobileCallbackPage />
			) : auth ? (
				<AuthProvider>
					<Session path={path} />
				</AuthProvider>
			) : (
				<p role="status">
					Sign-in is unavailable. The dashboard needs its Neon Auth URL.
				</p>
			)}
		</main>
	);
}
