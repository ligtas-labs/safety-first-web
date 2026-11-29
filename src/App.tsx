import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
	lazy,
	Suspense,
	useEffect,
	useState,
	useSyncExternalStore,
} from "react";
import { AuthProvider, useAuth } from "@/components/auth";
import { LoadingState } from "@/components/loading";
import { MobileAuthorization } from "@/components/mobile-authorization";
import { SignIn } from "@/components/sign-in";
import { auth } from "@/lib/auth-client";
import "./App.css";

const Dashboard = lazy(() =>
	import("@/components/dashboard").then(({ Dashboard }) => ({
		default: Dashboard,
	})),
);

function SignedIn({ name, email }: { name: string; email: string }) {
	const [client] = useState(
		() => new QueryClient({ defaultOptions: { queries: { retry: false } } }),
	);
	return (
		<QueryClientProvider client={client}>
			<Suspense fallback={<LoadingState message="Loading dashboard…" />}>
				<Dashboard name={name} email={email} />
			</Suspense>
		</QueryClientProvider>
	);
}
function subscribeToPath(change: () => void) {
	window.addEventListener("popstate", change);
	return () => window.removeEventListener("popstate", change);
}

function readPath() {
	return location.pathname;
}
function Session() {
	const session = useAuth();
	const path = useSyncExternalStore(subscribeToPath, readPath);
	useEffect(() => {
		if (
			path.startsWith("/mobile/") ||
			["/reset-password", "/forgot-password", "/recover", "/invite"].includes(
				path,
			)
		)
			return;
		if (session.data?.user && path !== "/dashboard")
			history.replaceState(null, "", "/dashboard");
		if (!session.data?.user && !session.isPending && path === "/dashboard")
			history.replaceState(null, "", "/sign-in");
	}, [path, session.data?.user, session.isPending]);
	if (["/mobile/login", "/mobile/consent"].includes(path))
		return <MobileAuthorization />;
	if (path === "/mobile/callback")
		return (
			<p role="status">
				Return to the Safety First Android app. If it did not open, check its
				supported links setting and restart sign-in.
			</p>
		);
	if (path === "/reset-password") return <SignIn reset />;
	if (["/recover", "/forgot-password"].includes(path))
		return <SignIn initialMode="recover" />;
	if (session.isInitializing && !session.data?.user)
		return <LoadingState message="Checking your session…" />;
	if (!session.data?.user) {
		return (
			<SignIn
				key={path}
				initialMode={path === "/sign-up" ? "signup" : "signin"}
			/>
		);
	}

	return (
		<SignedIn
			key={session.data.user.id}
			name={session.data.user.name}
			email={session.data.user.email}
		/>
	);
}
export default function App() {
	return (
		<main className="app-shell">
			{auth ? (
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
