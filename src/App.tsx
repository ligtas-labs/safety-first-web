import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { lazy, Suspense, useEffect, useState } from "react";
import { AuthProvider, useAuth } from "@/components/auth";
import { LoadingState } from "@/components/loading";
import { MobileAuthorization } from "@/components/mobile-authorization";
import { MobileCallback } from "@/components/mobile-authorization/mobile-callback";
import { SignIn } from "@/components/sign-in";
import { auth } from "@/lib/auth-client";
import { usePathname } from "@/lib/client-navigation";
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
		return <MobileAuthorization />;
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
	const path = usePathname();
	return (
		<main className="app-shell">
			{path === "/mobile/callback" ? (
				<MobileCallback />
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
