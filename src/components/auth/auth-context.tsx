import { createContext, type ReactNode, useContext } from "react";
import { auth } from "@/lib/auth-client";

type SessionState = ReturnType<NonNullable<typeof auth>["useSession"]>;

const AuthContext = createContext<SessionState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
	if (!auth) throw new Error("Missing Neon Auth configuration");
	const session = auth.useSession();
	return (
		<AuthContext.Provider value={session}>{children}</AuthContext.Provider>
	);
}

export function useAuth() {
	const session = useContext(AuthContext);
	if (!session) throw new Error("Missing AuthProvider");
	return session;
}
