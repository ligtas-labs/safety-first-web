import { revalidateLogic, useForm } from "@tanstack/react-form";
import { REGEXP_ONLY_DIGITS } from "input-otp";
import { ArrowLeft } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button, Input } from "@/components/ui";
import {
	InputOTP,
	InputOTPGroup,
	InputOTPSlot,
} from "@/components/ui/input-otp";
import { AuthLayout } from "@/layouts/AuthLayout";
import { auth, navigateOAuth } from "@/lib/auth-client";
import { rememberTeacherSignup } from "@/lib/signup-intent";
import {
	authDefaults,
	authSchemas,
	fieldError,
} from "../utils/auth-validation";
import { AuthFieldError } from "./auth-field-error";
import { PasswordField } from "./password-field";
import { SignInButton } from "./sign-in-button";
import { SignupProgress } from "./signup-progress";

const resendDelaySeconds = 60;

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

function rejectedCredentials(error: unknown) {
	if (!error || typeof error !== "object") return false;
	const response = error as {
		status?: number;
		statusCode?: number;
		code?: string;
	};
	const status = response.status ?? response.statusCode;
	return (
		status === 400 ||
		status === 401 ||
		status === 403 ||
		response.code === "INVALID_EMAIL_OR_PASSWORD" ||
		response.code === "INVALID_PASSWORD"
	);
}
export function SignIn({
	reset = false,
	initialMode = "signin",
	onVerified,
	onOAuthSignedIn,
	oauthQuery,
}: {
	reset?: boolean;
	initialMode?: keyof typeof authPaths;
	onVerified?: () => void;
	onOAuthSignedIn?: () => void;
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
	const currentStep =
		mode === "signup"
			? signupStep
			: mode === "verify" && signupVerification
				? 3
				: undefined;
	const screen = currentStep ? `signup-${currentStep}` : mode;
	const previousScreen = useRef(screen);
	useEffect(() => {
		if (previousScreen.current !== screen) heading.current?.focus();
		previousScreen.current = screen;
	}, [screen]);

	const form = useForm({
		defaultValues: authDefaults,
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
		if (
			!auth ||
			!address ||
			busy ||
			resending ||
			Date.now() < resendAvailableAt
		)
			return;

		setResending(true);
		setMessage("");
		setFailed(false);
		try {
			const { error } = await auth.$fetch("/email-otp/send-verification-otp", {
				method: "POST",
				body: { email: address, type: "email-verification" },
			});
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
		if (!auth) return;
		const email =
			mode === "verify" || (mode === "signup" && signupStep === 2)
				? address
				: values.email.trim();
		const password = values.password;
		const name = values.name.trim();
		setAddress(email);
		setMessage("");
		setFailed(false);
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
			let result: {
				error: { code?: string; message?: string; status?: number } | null;
			};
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
						if (!response.error) {
							if (response.data?.url) navigateOAuth(response.data.url);
							else onOAuthSignedIn?.();
						}
						result = response;
					} else {
						result = await auth.signIn.email({ email, password });
						if (!result.error && history.state?.sessionExpired === true) {
							history.replaceState(null, "", "/dashboard");
							window.dispatchEvent(new PopStateEvent("popstate"));
						}
					}
					break;
				case "verify":
					result = await auth.$fetch("/email-otp/verify-email", {
						method: "POST",
						body: { email, otp: values.otp },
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
					setMessage(
						rejectedCredentials(result.error)
							? "Invalid email or password."
							: "Sign-in is temporarily unavailable. Check your connection and try again.",
					);
					return;
				}
				throw new Error(result.error.message || "Request failed. Try again.");
			}
			if (mode === "signup") {
				if (accountType === "teacher") rememberTeacherSignup(email);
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
					? rejectedCredentials(error)
						? "Invalid email or password."
						: "Sign-in is temporarily unavailable. Check your connection and try again."
					: error instanceof Error
						? error.message
						: "Unable to connect. Try again.",
			);
		} finally {
			setBusy(false);
		}
	}

	const details = mode === "signup" && signupStep === 2;
	function goTo(option: keyof typeof authPaths) {
		setMode(option);
		setSignupStep(1);
		setResendAvailableAt(0);
		setResendSeconds(0);
		setSignupPassword("");
		form.reset({ ...authDefaults, email: form.getFieldValue("email") });
		setSignupVerification(false);
		setAccountType("student");
		setMessage("");
		setFailed(false);
	}

	function accountLink(
		option: keyof typeof authPaths,
		label: string,
		back = false,
	) {
		const content = (
			<>
				{back && <ArrowLeft size={15} aria-hidden="true" />}
				{label}
			</>
		);
		return oauthQuery ? (
			<Button
				type="button"
				variant="link"
				className="auth-text-link"
				disabled={busy}
				onClick={() => goTo(option)}
			>
				{content}
			</Button>
		) : (
			<a
				className="auth-text-link"
				href={authPaths[option]}
				onClick={(event) => {
					if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
						return;
					event.preventDefault();
					history.pushState(null, "", authPaths[option]);
					window.dispatchEvent(new PopStateEvent("popstate"));
				}}
			>
				{content}
			</a>
		);
	}

	return (
		<AuthLayout>
			<div className="auth-screen" key={screen}>
				{mode !== "signin" && (
					<div className="auth-back">
						{accountLink("signin", "Back to sign in", true)}
					</div>
				)}
				{currentStep && <SignupProgress current={currentStep} />}
				<h1 ref={heading} tabIndex={-1}>
					{details ? "Set up your profile" : titles[mode]}
				</h1>
				{mode === "signin" && (
					<p className="auth-description">
						Enter your email and password to continue.
					</p>
				)}
				{mode === "signup" && (
					<p className="auth-description">
						{details
							? "Tell us what to call you and how you plan to use Safety First."
							: "Start with your email and a password."}
					</p>
				)}
				{mode === "recover" && (
					<p className="auth-description">
						We will send a link to reset your password.
					</p>
				)}
				{mode === "reset" && (
					<p className="auth-description">
						Choose a new password of at least eight characters.
					</p>
				)}
				{mode === "verify" && (
					<p className="auth-description">
						Enter the six-digit code sent to <strong>{address.trim()}</strong>.
					</p>
				)}
				<form
					noValidate
					onSubmit={(event) => {
						event.preventDefault();
						const element = event.currentTarget;
						void form.handleSubmit().then(() => {
							requestAnimationFrame(() =>
								element
									.querySelector<HTMLElement>('[aria-invalid="true"]')
									?.focus(),
							);
						});
					}}
				>
					{details && (
						<>
							<form.Field name="name">
								{(field) => {
									const { error, ...attributes } = fieldError(
										"auth-name",
										field.state.meta.errors,
									);
									return (
										<div className="grid gap-2">
											<label htmlFor="auth-name">Display name</label>
											<Input
												id="auth-name"
												maxLength={120}
												className="aria-invalid:border-red-700!"
												name={field.name}
												value={field.state.value}
												onChange={(e) => field.handleChange(e.target.value)}
												onBlur={field.handleBlur}
												autoComplete="name"
												{...attributes}
											/>
											<AuthFieldError id="auth-name" error={error} />
										</div>
									);
								}}
							</form.Field>
							{!oauthQuery && (
								<fieldset className="account-types">
									<legend>Account type</legend>
									<div className="account-type-options">
										{(["student", "teacher"] as const).map((type) => (
											<label key={type} data-selected={accountType === type}>
												<input
													type="radio"
													name="accountType"
													value={type}
													checked={accountType === type}
													onChange={() => setAccountType(type)}
												/>
												<span>
													<strong>
														{type === "student" ? "Student" : "Teacher"}
													</strong>
													<span>
														{type === "student"
															? "Join an organization and enroll in classes."
															: "Manage classes. An administrator must provision access."}
													</span>
												</span>
											</label>
										))}
									</div>
								</fieldset>
							)}
						</>
					)}
					{!details && mode !== "reset" && mode !== "verify" && (
						<form.Field name="email" defaultValue={address}>
							{(field) => {
								const { error, ...attributes } = fieldError(
									"auth-email",
									field.state.meta.errors,
								);
								return (
									<div className="grid gap-2">
										<label htmlFor="auth-email">Email</label>
										<Input
											id="auth-email"
											className="aria-invalid:border-red-700!"
											name={field.name}
											type="email"
											value={field.state.value}
											onChange={(e) => field.handleChange(e.target.value)}
											onBlur={field.handleBlur}
											autoComplete="email"
											{...attributes}
										/>
										<AuthFieldError id="auth-email" error={error} />
									</div>
								);
							}}
						</form.Field>
					)}
					{mode === "verify" && (
						<form.Field name="otp">
							{(field) => {
								const { error, ...attributes } = fieldError(
									"auth-otp",
									field.state.meta.errors,
								);
								return (
									<div
										className="otp-field data-[invalid=true]:[&_[data-slot=input-otp-slot]]:border-red-700!"
										data-invalid={error ? true : undefined}
									>
										<label htmlFor="auth-otp">Verification code</label>
										<InputOTP
											id="auth-otp"
											name="otp"
											maxLength={6}
											value={field.state.value}
											onChange={field.handleChange}
											onBlur={field.handleBlur}
											{...attributes}
											pattern={REGEXP_ONLY_DIGITS}
											inputMode="numeric"
											required
											autoComplete="one-time-code"
										>
											<InputOTPGroup>
												{[0, 1, 2, 3, 4, 5].map((index) => (
													<InputOTPSlot key={index} index={index} />
												))}
											</InputOTPGroup>
										</InputOTP>
										<AuthFieldError id="auth-otp" error={error} />
									</div>
								);
							}}
						</form.Field>
					)}
					{!details && mode !== "recover" && mode !== "verify" && (
						<form.Field name="password">
							{(field) => (
								<PasswordField
									current={mode === "signin"}
									value={field.state.value}
									onChange={field.handleChange}
									onBlur={field.handleBlur}
									error={
										fieldError("auth-password", field.state.meta.errors).error
									}
									action={
										mode === "signin"
											? accountLink("recover", "Forgot password?")
											: undefined
									}
								/>
							)}
						</form.Field>
					)}
					{mode === "signup" && !details && (
						<form.Field name="confirmPassword">
							{(field) => (
								<PasswordField
									current={false}
									confirmation
									value={field.state.value}
									onChange={field.handleChange}
									onBlur={field.handleBlur}
									error={
										fieldError("auth-confirm-password", field.state.meta.errors)
											.error
									}
								/>
							)}
						</form.Field>
					)}
					{message && (
						<p
							className="auth-message"
							data-error={failed || undefined}
							role={failed ? "alert" : "status"}
						>
							{message}
						</p>
					)}
					<SignInButton busy={busy || resending}>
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
				{mode === "signin" && (
					<p className="auth-links">
						New to Safety First? {accountLink("signup", "Create an account")}
					</p>
				)}
				{mode === "verify" && (
					<div className="auth-links">
						<Button
							type="button"
							variant="link"
							className="auth-text-link"
							disabled={busy || resending || resendSeconds > 0}
							onClick={() => void resendVerification()}
						>
							{resending ? "Sending code…" : "Resend verification code"}
						</Button>
						{resendSeconds > 0 && (
							<p>Request another code in {resendSeconds}s.</p>
						)}
					</div>
				)}
				{mode === "signup" && (
					<p className="auth-links">
						Already have an account? {accountLink("signin", "Sign in")}
					</p>
				)}
			</div>
		</AuthLayout>
	);
}
