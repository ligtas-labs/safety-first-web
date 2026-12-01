import { useEffect } from "react";
import { LoadingState } from "@/components/shared/loading";
import { AuthProvider, useAuth } from "@/features/auth";
import { auth } from "@/lib/auth-client";
import { usePathname } from "@/lib/client-navigation";
import {
	DashboardPage,
	MobileAuthorizationPage,
	MobileCallbackPage,
	RecoverPasswordPage,
	ResetPasswordPage,
	SignInPage,
} from "@/pages";
import "./App.css";

function Session() {
	const session = useAuth();
	const path = usePathname();
	useEffect(() => {
		if (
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
	}, [path, session.data?.user, session.isPending]);
	if (["/mobile/login", "/mobile/consent"].includes(path))
		return <MobileAuthorizationPage />;
	if (path === "/reset-password") return <ResetPasswordPage />;
	if (["/recover", "/forgot-password"].includes(path))
		return <RecoverPasswordPage />;
	if (session.isInitializing && !session.data?.user)
		return <LoadingState message="Checking your session…" />;
	if (!session.data?.user) {
		return <SignInPage key={path} signup={path === "/sign-up"} />;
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
					<Session />
				</AuthProvider>
			) : (
				<p role="status">
					Sign-in is unavailable. The dashboard needs its Neon Auth URL.
				</p>
			)}
		</main>
	);
}
