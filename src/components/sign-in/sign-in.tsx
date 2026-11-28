import { type FormEvent, useState } from "react";
import { Button, Input } from "@/components/ui";
import {
	InputOTP,
	InputOTPGroup,
	InputOTPSlot,
} from "@/components/ui/input-otp";
import { auth, navigateOAuth } from "@/lib/auth-client";
import { rememberTeacherSignup } from "@/lib/signup-intent";
import { AuthLayout } from "./auth-layout";
import { PasswordField } from "./password-field";
import { SignInButton } from "./sign-in-button";

const authPaths = {
	signin: "/sign-in",
	signup: "/sign-up",
	recover: "/forgot-password",
};
const titles = {
	signin: "Sign in",
	signup: "Create account",
	recover: "Forgot password",
	reset: "Set new password",
	verify: "Verify email",
};

export function SignIn({
	reset = false,
	initialMode = "signin",
	onVerified,
	oauthQuery,
}: {
	reset?: boolean;
	initialMode?: keyof typeof authPaths;
	onVerified?: () => void;
	oauthQuery?: string;
}) {
	const [mode, setMode] = useState<keyof typeof titles>(
		reset ? "reset" : initialMode,
	);
	const [signupStep, setSignupStep] = useState<1 | 2>(1);
	const [signupPassword, setSignupPassword] = useState("");
	const [accountType, setAccountType] = useState<"student" | "teacher">(
		"student",
	);
	const [message, setMessage] = useState("");
	const [address, setAddress] = useState("");
	const [busy, setBusy] = useState(false);

	async function submit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (!auth) return;
		const data = new FormData(event.currentTarget);
		const email = address.trim();
		const password = String(data.get("password") ?? "");
		const name = String(data.get("name") ?? "").trim();
		setMessage("");
		if (mode === "signup" && signupStep === 1) {
			setSignupPassword(password);
			setSignupStep(2);
			return;
		}
		setBusy(true);
		try {
			const resetToken = new URLSearchParams(location.search).get("token");
			if (mode === "reset" && !resetToken)
				throw new Error("This reset link is invalid. Request a new one.");
			let result: { error: { code?: string; message?: string } | null };
			switch (mode) {
				case "signup":
					result = await auth.signUp.email({
						email,
						password: signupPassword,
						name,
						callbackURL: oauthQuery
							? location.href
							: new URL("/sign-in", location.origin).href,
					});
					break;
				case "signin":
					if (oauthQuery) {
						const response = await auth.$fetch<{ url?: string }>(
							"/sign-in/email",
							{
								method: "POST",
								body: { email, password, oauth_query: oauthQuery },
							},
						);
						if (response.data?.url) navigateOAuth(response.data.url);
						result = response;
					} else result = await auth.signIn.email({ email, password });
					break;
				case "verify":
					result = await auth.$fetch("/email-otp/verify-email", {
						method: "POST",
						body: { email, otp: String(data.get("otp") ?? "") },
					});
					break;
				case "recover":
					result = await auth.requestPasswordReset({
						email,
						redirectTo: `${location.origin}/reset-password`,
					});
					break;
				case "reset":
					result = await auth.resetPassword({
						token: resetToken ?? "",
						newPassword: password,
					});
					break;
			}
			if (result.error) {
				if (mode === "signin" && result.error.code === "EMAIL_NOT_VERIFIED") {
					setMode("verify");
					setMessage("Check your email for a verification code.");
					return;
				}
				throw new Error(result.error.message || "Request failed. Try again.");
			}
			if (mode === "signup") {
				if (accountType === "teacher") rememberTeacherSignup(email);
				setSignupPassword("");
				setMode("verify");
				setMessage("Enter the six-digit code sent to your email.");
			}
			if (mode === "verify") {
				setMode("signin");
				setMessage("Email verified. You can now sign in.");
				onVerified?.();
			}
			if (mode === "recover")
				setMessage(
					"If the address has an account, check your email for a reset link.",
				);
			if (mode === "reset") {
				history.replaceState(null, "", "/sign-in");
				setMode("signin");
				setMessage("Password updated. Sign in to continue.");
			}
		} catch (error) {
			setMessage(
				error instanceof Error
					? error.message
					: "Unable to connect. Try again.",
			);
		} finally {
			setBusy(false);
		}
	}

	const details = mode === "signup" && signupStep === 2;
	const options = (["signin", "signup", "recover"] as const).filter(
		(option) => option !== mode,
	);
	return (
		<AuthLayout>
			<h1>{details ? "Choose your account type" : titles[mode]}</h1>
			{mode === "signup" && <p className="auth-step">Step {signupStep} of 3</p>}
			{mode === "verify" && <p className="auth-step">Code sent to {address}</p>}
			<form onSubmit={submit}>
				{details && (
					<>
						<label htmlFor="auth-name">
							Display name
							<Input
								id="auth-name"
								name="name"
								maxLength={120}
								required
								autoComplete="name"
							/>
						</label>
						{!oauthQuery && (
							<fieldset className="account-types">
								<legend>Account type</legend>
								<label>
									<input
										type="radio"
										name="accountType"
										value="student"
										checked={accountType === "student"}
										onChange={() => setAccountType("student")}
									/>{" "}
									Student
								</label>
								<label>
									<input
										type="radio"
										name="accountType"
										value="teacher"
										checked={accountType === "teacher"}
										onChange={() => setAccountType("teacher")}
									/>{" "}
									Teacher
								</label>
								{accountType === "teacher" && (
									<p>Teacher access requires a provisioned account.</p>
								)}
							</fieldset>
						)}
					</>
				)}
				{!details && mode !== "reset" && mode !== "verify" && (
					<label htmlFor="auth-email">
						Email
						<Input
							id="auth-email"
							name="email"
							type="email"
							value={address}
							onChange={(e) => setAddress(e.target.value)}
							required
							autoComplete="email"
						/>
					</label>
				)}
				{mode === "verify" && (
					<div className="otp-field">
						<label htmlFor="auth-otp">Verification code</label>
						<InputOTP
							id="auth-otp"
							name="otp"
							maxLength={6}
							pattern="[0-9]*"
							required
							autoComplete="one-time-code"
						>
							<InputOTPGroup>
								{[0, 1, 2, 3, 4, 5].map((index) => (
									<InputOTPSlot key={index} index={index} />
								))}
							</InputOTPGroup>
						</InputOTP>
					</div>
				)}
				{!details && mode !== "recover" && mode !== "verify" && (
					<PasswordField current={mode === "signin"} />
				)}
				<SignInButton busy={busy}>
					{mode === "signup"
						? details
							? "Send verification code"
							: "Continue"
						: titles[mode]}
				</SignInButton>
				{details && (
					<Button
						type="button"
						variant="outline"
						disabled={busy}
						onClick={() => setSignupStep(1)}
					>
						Back
					</Button>
				)}
			</form>
			<p role="status">{message}</p>
			<nav className="auth-links" aria-label="Account options">
				{options.map((option) =>
					oauthQuery ? (
						<Button
							key={option}
							type="button"
							variant="link"
							disabled={busy}
							onClick={() => {
								setMode(option);
								setSignupStep(1);
								setSignupPassword("");
								setMessage("");
							}}
						>
							{titles[option]}
						</Button>
					) : (
						<a
							key={option}
							href={authPaths[option]}
							onClick={(event) => {
								if (
									event.metaKey ||
									event.ctrlKey ||
									event.shiftKey ||
									event.altKey ||
									(option === "signin" && location.pathname === "/invite")
								)
									return;
								event.preventDefault();
								history.pushState(null, "", authPaths[option]);
								window.dispatchEvent(new PopStateEvent("popstate"));
							}}
						>
							{titles[option]}
						</a>
					),
				)}
			</nav>
		</AuthLayout>
	);
}
