import { lazy, Suspense, useEffect } from "react";
import { LoadingState } from "@/components/shared/loading";
import { AuthProvider, useAuth } from "@/contexts/auth-context";
import { authConfigured, SignIn } from "@/features/auth";
import {
	CLASS_JOIN_PATH,
	clearInvite,
	rememberInvite,
	takeInvite,
} from "@/features/classes/utils/class-invite-link";
import {
	MobileAuthorization,
	MobileCallback,
} from "@/features/mobile-authorization";
import { usePathname } from "@/hooks/use-pathname";
import { navigate } from "@/lib/client-navigation";
import { InvitationPage } from "@/pages/invitation-page";
import { SignInPage } from "@/pages/sign-in-page";
import "./App.css";

const DashboardPage = lazy(() => import("@/pages/dashboard-page"));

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
		if (location.pathname !== path) return;
		if (path === CLASS_JOIN_PATH) {
			if (session.user) clearInvite();
			else if (!session.isPending) rememberInvite(location.search);
		}
		if (
			session.user &&
			["/", "/sign-in", "/sign-up", "/dashboard"].includes(path)
		)
			navigate(takeInvite() ?? "/dashboard", { replace: true });
		if (
			!session.user &&
			!session.isPending &&
			!["/", "/sign-in", "/sign-up"].includes(path)
		)
			navigate("/sign-in", { replace: true });
	}, [expired, path, session.user, session.isPending]);
	if (["/mobile/login", "/mobile/consent"].includes(path))
		return <MobileAuthorization />;
	if (path === "/reset-password") return <SignIn reset />;
	if (["/recover", "/forgot-password"].includes(path))
		return <SignIn initialMode="recover" />;
	if (session.isInitializing && !session.user)
		return <LoadingState layout="brand" message="Checking your session…" />;
	if (path === "/invite") return <InvitationPage />;
	if (expired || !session.user) {
		return (
			<SignInPage key={path} signup={path === "/sign-up"} expired={expired} />
		);
	}

	return (
		<Suspense fallback={<LoadingState message="Loading dashboard..." />}>
			<DashboardPage
				key={session.user.id}
				name={session.user.name}
				email={session.user.email}
			/>
		</Suspense>
	);
}
export default function App() {
	const path = usePathname();
	return (
		<main className="app-shell">
			{path === "/mobile/callback" ? (
				<MobileCallback />
			) : authConfigured ? (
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
