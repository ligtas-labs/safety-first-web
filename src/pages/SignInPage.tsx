import { SignIn } from "@/features/auth";

export function SignInPage({ signup }: { signup: boolean }) {
	return <SignIn initialMode={signup ? "signup" : "signin"} />;
}
