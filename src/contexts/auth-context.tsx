import {
	createContext,
	type ReactNode,
	useCallback,
	useContext,
	useEffect,
	useState,
} from "react";
import {
	requireAuth,
	signInForMobile,
	signInWithEmail,
} from "@/features/auth/api/auth-api";

import {
	CLASS_JOIN_PATH,
	clearInvite,
} from "@/features/classes/utils/class-invite-link";
import { navigate } from "@/lib/client-navigation";

type SessionState = ReturnType<ReturnType<typeof requireAuth>["useSession"]>;

const AuthContext = createContext<{
	user: NonNullable<SessionState["data"]>["user"] | undefined;
	session: NonNullable<SessionState["data"]>["session"] | undefined;
	isPending: boolean;
	isInitializing: boolean;
	signIn: typeof signInWithEmail;
	signInForMobile: typeof signInForMobile;
	signOut: () => Promise<void>;
	expireSession: () => void;
} | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
	const auth = requireAuth();
	const { data, isPending } = auth.useSession();
	const [hasChecked, setHasChecked] = useState(!isPending);
	useEffect(() => {
		if (!isPending) setHasChecked(true);
	}, [isPending]);

	const signIn = useCallback(async (email: string, password: string) => {
		const result = await signInWithEmail(email, password);
		if (!result.error && history.state?.sessionExpired === true) {
			history.replaceState(null, "", "/dashboard");
			window.dispatchEvent(new PopStateEvent("popstate"));
		}
		return result;
	}, []);

	const signOut = useCallback(async () => {
		clearInvite();
		if (location.pathname === CLASS_JOIN_PATH)
			navigate("/dashboard", { replace: true });
		const result = await auth.signOut();
		if (result?.error) throw new Error("Could not sign out. Please retry.");
	}, [auth]);

	const expireSession = useCallback(() => {
		history.replaceState({ sessionExpired: true }, "", "/sign-in");
		window.dispatchEvent(new PopStateEvent("popstate"));
		void Promise.resolve(auth.signOut()).catch(() => {});
	}, [auth]);

	return (
		<AuthContext.Provider
			value={{
				user: data?.user,
				session: data?.session,
				isPending,
				isInitializing: !hasChecked && isPending,
				signIn,
				signInForMobile,
				signOut,
				expireSession,
			}}
		>
			{children}
		</AuthContext.Provider>
	);
}

export function useAuth() {
	const context = useContext(AuthContext);
	if (!context) throw new Error("Missing AuthProvider");
	return context;
}
