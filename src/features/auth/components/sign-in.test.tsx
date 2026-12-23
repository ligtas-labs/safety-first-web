// @vitest-environment jsdom

import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { mocks } from "@/test/auth-client-fixture";
import { renderAuth } from "@/test/render-auth";
import { SignIn } from "./sign-in";

vi.mock(
	"@/lib/auth-client",
	async () => (await import("@/test/auth-client-fixture")).authClientMock,
);

test("a failed sign-in displays the provider error", async () => {
	const user = userEvent.setup();
	mocks.signin.mockResolvedValue({
		error: { status: 401, message: "Invalid credentials" },
	});
	renderAuth(<SignIn />);
	await user.type(screen.getByLabelText("Email"), "sam@example.test");
	await user.type(screen.getByLabelText("Password"), "wrong");
	await user.click(screen.getByRole("button", { name: "Sign in" }));
	expect(await screen.findByText("Invalid email or password.")).toBeDefined();
});
test("invalid sign-in inputs show their reason and clear as they are corrected", async () => {
	const user = userEvent.setup();
	mocks.signin.mockResolvedValue({ error: null });
	renderAuth(<SignIn />);
	const email = screen.getByLabelText("Email");
	const password = screen.getByLabelText("Password");
	await user.type(email, "invalid");
	await user.click(screen.getByRole("button", { name: "Sign in" }));
	expect(email.getAttribute("aria-invalid")).toBe("true");
	expect(password.getAttribute("aria-invalid")).toBe("true");
	expect(screen.getByText("Enter a valid email address.")).toBeDefined();
	expect(screen.getByText("Enter your password.")).toBeDefined();
	expect(mocks.signin).not.toHaveBeenCalled();
	await user.clear(email);
	await user.type(email, "sam@example.test");
	await user.type(password, "synthetic123");
	expect(email.getAttribute("aria-invalid")).toBeNull();
	expect(password.getAttribute("aria-invalid")).toBeNull();
	await user.click(screen.getByRole("button", { name: "Sign in" }));
	await waitFor(() => expect(mocks.signin).toHaveBeenCalledOnce());
});

test("Android browser sign-in resumes the handoff when Neon returns a session without a redirect", async () => {
	const user = userEvent.setup();
	const onOAuthSignedIn = vi.fn();
	mocks.verify.mockResolvedValue({ data: {}, error: null });
	renderAuth(
		<SignIn oauthQuery="state=fixture" onOAuthSignedIn={onOAuthSignedIn} />,
	);
	await user.type(screen.getByLabelText("Email"), "sam@example.test");
	await user.type(screen.getByLabelText("Password"), "synthetic123");
	await user.click(screen.getByRole("button", { name: "Sign in" }));
	await waitFor(() => expect(onOAuthSignedIn).toHaveBeenCalledOnce());
});

test.each([
	[400, "INVALID_REQUEST", "Return to the Android app"],
	[403, "ORIGIN_NOT_ALLOWED", "Sign-in is temporarily unavailable"],
	[401, "INVALID_EMAIL_OR_PASSWORD", "Invalid email or password."],
])("Android sign-in distinguishes %s %s", async (status, code, message) => {
	const user = userEvent.setup();
	mocks.verify.mockResolvedValue({ error: { status, code } });
	renderAuth(<SignIn oauthQuery="state=fixture" />);
	await user.type(screen.getByLabelText("Email"), "sam@example.test");
	await user.type(screen.getByLabelText("Password"), "synthetic123");
	await user.click(screen.getByRole("button", { name: "Sign in" }));
	expect(
		await screen.findByText(String(message), { exact: false }),
	).toBeDefined();
});
