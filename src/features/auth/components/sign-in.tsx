import { REGEXP_ONLY_DIGITS } from "input-otp";
import { ArrowLeft } from "lucide-react";
import { useErrorToast } from "@/components/shared/notifications";
import { Button, Input } from "@/components/ui";
import {
	InputOTP,
	InputOTPGroup,
	InputOTPSlot,
} from "@/components/ui/input-otp";
import { AuthLayout } from "@/layouts/auth-layout";
import { fieldLength } from "@/lib/forms/field-lengths";
import {
	authPaths,
	type SignInFlowOptions,
	titles,
	useSignInFlow,
} from "../hooks/use-sign-in-flow";
import { fieldError } from "../utils/auth-validation";
import { AuthFieldError } from "./auth-field-error";
import { PasswordField } from "./password-field";
import { SignInButton } from "./sign-in-button";
import { SignupProgress } from "./signup-progress";

export function SignIn(options: SignInFlowOptions) {
	const { oauthQuery, invitation } = options;
	const {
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
	} = useSignInFlow(options);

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
		return oauthQuery || invitation ? (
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

	useErrorToast(failed ? message : undefined);

	return (
		<AuthLayout>
			<div
				className={invitation ? "auth-screen auth-invitation" : "auth-screen"}
				key={screen}
			>
				{mode !== "signin" && !invitation && (
					<div className="auth-back">
						{accountLink("signin", "Back to sign in", true)}
					</div>
				)}
				{currentStep && <SignupProgress current={currentStep} />}
				<h1 ref={heading} tabIndex={-1}>
					{invitation && mode === "signup" && !details
						? "You’re invited"
						: details
							? "Set up your profile"
							: titles[mode]}
				</h1>
				{mode === "signin" && (
					<p className="auth-description">
						{invitation
							? "Sign in with your invited email to continue."
							: "Enter your email and password to continue."}
					</p>
				)}
				{mode === "signup" && (
					<p className="auth-description">
						{invitation
							? `Join ${invitation.organizationName} as a ${invitation.role}. Set up your account to continue.`
							: details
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
												maxLength={fieldLength.displayName}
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
							{!oauthQuery && !invitation && (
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
											readOnly={!!invitation}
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
											maxLength={fieldLength.verificationCode}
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
									confirmationLabel={
										invitation ? "Confirm Password" : undefined
									}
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
					{message && !failed && (
						<p className="auth-message" role="status">
							{message}
						</p>
					)}
					<SignInButton busy={busy || resending}>
						{mode === "signup"
							? details || invitation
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
				{(mode === "signup" || (invitation && mode === "recover")) && (
					<p className="auth-links">
						Already have an account? {accountLink("signin", "Sign in")}
					</p>
				)}
			</div>
		</AuthLayout>
	);
}
