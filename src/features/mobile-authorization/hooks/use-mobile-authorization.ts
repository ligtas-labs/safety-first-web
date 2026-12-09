import { useState } from "react";
import { useAuth } from "@/contexts/auth-context";
import { navigateOAuth } from "@/lib/auth-client";
import { authorizeMobile } from "../api/mobile-authorization-api";

export function useMobileAuthorization(consent: boolean, query: string) {
	const { signOut } = useAuth();
	const [error, setError] = useState("");
	const [busy, setBusy] = useState(false);
	async function send(accept: boolean) {
		setBusy(true);
		setError("");
		try {
			const result = await authorizeMobile(consent, accept, query);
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
			await signOut();
		} catch {
			setError("Could not sign out. Please retry.");
			setBusy(false);
		}
	}
	return { error, busy, send, switchAccount };
}
