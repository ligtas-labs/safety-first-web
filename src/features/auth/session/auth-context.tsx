import {
	createContext,
	type ReactNode,
	useContext,
	useEffect,
	useState,
} from "react";
import { auth } from "@/lib/auth-client";

type SessionState = ReturnType<NonNullable<typeof auth>["useSession"]>;

const AuthContext = createContext<
	(SessionState & { isInitializing: boolean }) | null
>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
	if (!auth) throw new Error("Missing Neon Auth configuration");
	const session = auth.useSession();
	const [hasChecked, setHasChecked] = useState(!session.isPending);
	useEffect(() => {
		if (!session.isPending) setHasChecked(true);
	}, [session.isPending]);
	return (
		<AuthContext.Provider
			value={{ ...session, isInitializing: !hasChecked && session.isPending }}
		>
			{children}
		</AuthContext.Provider>
	);
}

export function useAuth() {
	const session = useContext(AuthContext);
	if (!session) throw new Error("Missing AuthProvider");
	return session;
}
