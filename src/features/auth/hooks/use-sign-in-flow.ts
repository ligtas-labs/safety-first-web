import { revalidateLogic, useForm } from "@tanstack/react-form";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/contexts/auth-context";
import { navigateOAuth } from "@/lib/auth-client";
import { rememberTeacherSignup } from "@/lib/signup-intent";
import {
	requestPasswordReset,
	resendEmailVerification,
	resetPassword,
	signUp,
	verifyEmail,
} from "../api/auth-api";
import { authDefaults, authSchemas } from "../utils/auth-validation";

const resendDelaySeconds = 60;

export const authPaths = {
	signin: "/sign-in",
	signup: "/sign-up",
	recover: "/forgot-password",
};
export const titles = {
	signin: "Sign in",
	signup: "Create account",
	recover: "Forgot password",
	reset: "Set new password",
	verify: "Verify email",
};

function needsEmailVerification(error: unknown): boolean {
	if (!error || typeof error !== "object") return false;
	if (
		"code" in error &&
		(error.code === "EMAIL_NOT_VERIFIED" ||
			error.code === "email_not_confirmed")
	)
		return true;
	return (
		"error" in error &&
		!!error.error &&
		typeof error.error === "object" &&
		"code" in error.error &&
		error.error.code === "EMAIL_NOT_VERIFIED"
	);
}

function signInError(error: unknown, mobile: boolean) {
	const response = error as {
		status?: number;
		statusCode?: number;
		code?: string;
	} | null;
	const status = response?.status ?? response?.statusCode;
	if (
		response?.code === "INVALID_EMAIL_OR_PASSWORD" ||
		response?.code === "INVALID_PASSWORD" ||
		(!response?.code && status === 401)
	) {
		return "Invalid email or password.";
	}
	if (mobile && (status === 400 || response?.code === "INVALID_REQUEST")) {
		return "Could not verify this sign-in request. Return to the Android app and start sign-in again.";
	}
	return "Sign-in is temporarily unavailable. Check your connection and try again.";
}
export type SignInFlowOptions = {
	reset?: boolean;
	initialMode?: keyof typeof authPaths | "verify";
	invitation?: { email: string; organizationName: string; role: string };
	onVerified?: () => void;
	onOAuthSignedIn?: () => void;
	oauthQuery?: string;
};

export function useSignInFlow({
	reset = false,
	initialMode = "signin",
	invitation,
	onVerified,
	onOAuthSignedIn,
	oauthQuery,
}: SignInFlowOptions) {
	const { signIn, signInForMobile } = useAuth();
	const [mode, setMode] = useState<keyof typeof titles>(
		reset ? "reset" : initialMode,
	);
	const [signupStep, setSignupStep] = useState<1 | 2>(1);
	const [signupPassword, setSignupPassword] = useState("");
	const [accountType, setAccountType] = useState<"student" | "teacher">(
		"student",
	);
	const [message, setMessage] = useState("");
	const [address, setAddress] = useState(invitation?.email ?? "");
	const [busy, setBusy] = useState(false);
	const [signupVerification, setSignupVerification] = useState(false);
	const [failed, setFailed] = useState(false);
	const [resendAvailableAt, setResendAvailableAt] = useState(0);
	const [resendSeconds, setResendSeconds] = useState(0);
	const [resending, setResending] = useState(false);
	const heading = useRef<HTMLHeadingElement>(null);

	useEffect(() => {
		if (mode !== "verify" || !resendAvailableAt) return;
		const interval = window.setInterval(() => {
			const seconds = Math.max(
				0,
				Math.ceil((resendAvailableAt - Date.now()) / 1000),
			);
			setResendSeconds(seconds);
			if (!seconds) window.clearInterval(interval);
		}, 1000);
		return () => window.clearInterval(interval);
	}, [mode, resendAvailableAt]);
	const currentStep: 1 | 2 | 3 | undefined =
		mode === "signup" && !invitation
			? signupStep
			: mode === "verify" && signupVerification && !invitation
				? 3
				: undefined;
	const screen = currentStep ? `signup-${currentStep}` : mode;
	const previousScreen = useRef(screen);
	useEffect(() => {
		if (previousScreen.current !== screen) heading.current?.focus();
		previousScreen.current = screen;
	}, [screen]);

	const form = useForm({
		defaultValues: { ...authDefaults, email: invitation?.email ?? "" },
		validationLogic: revalidateLogic(),
		validators: {
			onDynamic:
				mode === "signup"
					? authSchemas[`signup-${signupStep}`]
					: authSchemas[mode],
		},
		onSubmit: ({ value }) => submit(value),
	});

	function startResendCooldown() {
		setResendAvailableAt(Date.now() + resendDelaySeconds * 1000);
		setResendSeconds(resendDelaySeconds);
	}

	async function resendVerification() {
		if (!address || busy || resending || Date.now() < resendAvailableAt) return;

		setResending(true);
		setMessage("");
		setFailed(false);
		try {
			const { error } = await resendEmailVerification(address);
			if (error) {
				if (error.status === 429) startResendCooldown();
				setFailed(true);
				setMessage(
					error.status === 429
						? "Too many requests. Wait before requesting another code."
						: "Could not resend the code. Try again.",
				);
				return;
			}
			startResendCooldown();
			form.setFieldValue("otp", "");
			setMessage("New code requested. Check your inbox and spam folder.");
		} catch {
			setFailed(true);
			setMessage(
				"Could not resend the code. Check your connection and try again.",
			);
		} finally {
			setResending(false);
		}
	}

	async function submit(values: typeof authDefaults) {
		if (resending) return;
		const email =
			invitation?.email ??
			(mode === "verify" || (mode === "signup" && signupStep === 2)
				? address
				: values.email.trim());
		const password = values.password;
		const name = values.name.trim();
		setAddress(email);
		setMessage("");
		setFailed(false);
		if (mode === "signup" && signupStep === 1 && !invitation) {
			setSignupPassword(password);
			setSignupStep(2);
			return;
		}
		setBusy(true);
		try {
			const resetToken = new URLSearchParams(location.search).get("token");
			if (mode === "reset" && !resetToken)
				throw new Error("This reset link is invalid. Request a new one.");
			let result: {
				error: { code?: string; message?: string; status?: number } | null;
			};
			switch (mode) {
				case "signup":
					result = await signUp(
						email,
						invitation ? password : signupPassword,
						invitation ? email.split("@")[0] : name,
						oauthQuery
							? location.href
							: new URL("/sign-in", location.origin).href,
					);
					break;
				case "signin":
					if (oauthQuery) {
						const response = await signInForMobile(email, password, oauthQuery);
						if (!response.error) {
							if (response.data?.url) navigateOAuth(response.data.url);
							else onOAuthSignedIn?.();
						}
						result = response;
					} else {
						result = await signIn(email, password);
					}
					break;
				case "verify":
					result = await verifyEmail(email, values.otp);
					break;
				case "recover":
					result = await requestPasswordReset(
						email,
						`${location.origin}/reset-password`,
					);
					break;
				case "reset":
					result = await resetPassword(resetToken ?? "", password);
					break;
			}
			if (result.error) {
				if (mode === "signin" && needsEmailVerification(result.error)) {
					setSignupVerification(false);
					setResendAvailableAt(0);
					setResendSeconds(0);
					form.reset({ ...authDefaults, email });
					setMode("verify");
					setMessage("Check your email for a verification code.");
					return;
				}
				if (mode === "signin") {
					setFailed(true);
					setMessage(signInError(result.error, Boolean(oauthQuery)));
					return;
				}
				throw new Error(result.error.message || "Request failed. Try again.");
			}
			if (mode === "signup") {
				if (!invitation && accountType === "teacher")
					rememberTeacherSignup(email);
				setSignupPassword("");
				form.reset({ ...authDefaults, email });
				setSignupVerification(true);
				startResendCooldown();
				setMode("verify");
			}
			if (mode === "verify") {
				form.reset({ ...authDefaults, email });
				setMode("signin");
				setMessage("Email verified. You can now sign in.");
				onVerified?.();
			}
			if (mode === "recover")
				setMessage(
					"If the address has an account, check your email for a reset link.",
				);
			if (mode === "reset") {
				form.reset();
				history.replaceState(null, "", "/sign-in");
				setMode("signin");
				setMessage("Password updated. Sign in to continue.");
			}
		} catch (error) {
			if (mode === "signin" && needsEmailVerification(error)) {
				setSignupVerification(false);
				setResendAvailableAt(0);
				setResendSeconds(0);
				form.reset({ ...authDefaults, email });
				setMode("verify");
				return;
			}
			setFailed(true);
			setMessage(
				mode === "signin"
					? signInError(error, Boolean(oauthQuery))
					: error instanceof Error
						? error.message
						: "Unable to connect. Try again.",
			);
		} finally {
			setBusy(false);
		}
	}

	const details = !invitation && mode === "signup" && signupStep === 2;
	function goTo(option: keyof typeof authPaths) {
		setMode(option);
		setSignupStep(1);
		setResendAvailableAt(0);
		setResendSeconds(0);
		setSignupPassword("");
		form.reset({
			...authDefaults,
			email: invitation?.email ?? form.getFieldValue("email"),
		});
		setSignupVerification(false);
		setAccountType("student");
		setMessage("");
		setFailed(false);
	}

	return {
		mode,
		setSignupStep,
		accountType,
		setAccountType,
		message,
		address,
		busy,
		failed,
		resendSeconds,
		resending,
		heading,
		currentStep,
		screen,
		form,
		resendVerification,
		details,
		goTo,
	};
}
