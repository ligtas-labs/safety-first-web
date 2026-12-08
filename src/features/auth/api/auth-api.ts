import { auth } from "@/lib/auth-client";

export function requireAuth() {
	if (!auth) throw new Error("Missing Neon Auth configuration");
	return auth;
}

export function signInWithEmail(email: string, password: string) {
	return requireAuth().signIn.email({ email, password });
}

export function signInForMobile(
	email: string,
	password: string,
	oauthQuery: string,
) {
	return requireAuth().$fetch<{ url?: string }>("/sign-in/email", {
		method: "POST",
		body: { email, password, oauth_query: oauthQuery },
	});
}

export function signUp(
	email: string,
	password: string,
	name: string,
	callbackURL: string,
) {
	return requireAuth().signUp.email({ email, password, name, callbackURL });
}

export function resendEmailVerification(email: string) {
	return requireAuth().$fetch("/email-otp/send-verification-otp", {
		method: "POST",
		body: { email, type: "email-verification" },
	});
}

export function verifyEmail(email: string, otp: string) {
	return requireAuth().$fetch("/email-otp/verify-email", {
		method: "POST",
		body: { email, otp },
	});
}

export function requestPasswordReset(email: string, redirectTo: string) {
	return requireAuth().requestPasswordReset({ email, redirectTo });
}

export function resetPassword(token: string, newPassword: string) {
	return requireAuth().resetPassword({ token, newPassword });
}

export const authConfigured = !!auth;
