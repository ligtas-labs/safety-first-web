import { useState } from "react";
import { useAuth } from "@/contexts/auth-context";
import { navigateOAuth } from "@/lib/auth-client";
import { authorizeMobile } from "../api/mobile-authorization-api";

export function useMobileAuthorization(consent: boolean, query: string) {
	const { signOut } = useAuth();
	const restart =
		"This request may have expired. Return to the Android app and start sign-in again.";
	const [error, setError] = useState("");
	const [busy, setBusy] = useState(false);
	async function send(accept: boolean) {
		setBusy(true);
		setError("");
		try {
			const result = await authorizeMobile(consent, accept, query);
			if (result.error || !result.data?.url) throw new Error(restart);
			navigateOAuth(result.data.url);
		} catch (e) {
			setError(
				e instanceof Error &&
					(e.message === restart ||
						e.message.startsWith("HTTP 400") ||
						("status" in e && e.status === 400))
					? restart
					: "Could not continue. Please try again.",
			);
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
