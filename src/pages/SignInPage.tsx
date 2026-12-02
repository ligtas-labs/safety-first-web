import { SignIn } from "@/features/auth";

export function SignInPage({
	signup,
	expired = false,
}: {
	signup: boolean;
	expired?: boolean;
}) {
	return (
		<>
			{expired && (
				<p role="alert">Your session expired. Please sign in again.</p>
			)}
			<SignIn initialMode={signup ? "signup" : "signin"} />
		</>
	);
}
