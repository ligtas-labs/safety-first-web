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

test("signup moves to verification and submits the emailed code for that address", async () => {
	const user = userEvent.setup();
	mocks.signup.mockResolvedValue({ error: null });
	mocks.verify.mockResolvedValue({ error: null });
	const onVerified = vi.fn();
	history.replaceState(null, "", "/mobile/login?state=fixture");
	renderAuth(
		<SignIn
			initialMode="signup"
			oauthQuery="state=fixture"
			onVerified={onVerified}
		/>,
	);
	await user.type(screen.getByLabelText("Email"), "sam@example.test");
	await user.type(screen.getByLabelText("Password"), "synthetic123");
	const confirmation = screen.getByLabelText("Confirm password", {
		exact: true,
	});
	await user.type(confirmation, "different123");
	const continueButton = screen.getByRole("button", { name: "Continue" });
	await user.click(continueButton);
	expect(await screen.findByText("Passwords do not match.")).toBeDefined();
	expect(confirmation).toHaveProperty("value", "different123");
	await user.clear(confirmation);
	await user.type(confirmation, "synthetic123");
	await user.click(continueButton);
	expect(document.activeElement).toBe(
		screen.getByRole("heading", { name: "Set up your profile" }),
	);
	expect(
		screen
			.getByText("Profile details")
			.closest("li")
			?.getAttribute("aria-current"),
	).toBe("step");
	await user.type(screen.getByLabelText("Display name"), "Sam");
	await user.click(
		screen.getByRole("button", { name: "Send verification code" }),
	);
	const codeInput = await screen.findByLabelText("Verification code");
	expect(mocks.signup).toHaveBeenCalledWith(
		expect.objectContaining({
			email: "sam@example.test",
			password: "synthetic123",
			name: "Sam",
		}),
	);
	expect(document.activeElement).toBe(
		screen.getByRole("heading", { name: "Verify email" }),
	);
	expect(
		screen
			.getByText("Verify email", { selector: "li span" })
			.closest("li")
			?.getAttribute("aria-current"),
	).toBe("step");
	const resend = screen.getByRole("button", {
		name: "Resend verification code",
	});
	expect(resend).toHaveProperty("disabled", true);
	expect(screen.getByText(/Request another code in \d+s/)).toBeDefined();
	const time = vi.spyOn(Date, "now").mockReturnValue(Date.now() + 61_000);
	await waitFor(() => expect(resend).toHaveProperty("disabled", false), {
		timeout: 2000,
	});
	await user.click(resend);
	expect(mocks.verify).toHaveBeenCalledWith(
		"/email-otp/send-verification-otp",
		{
			method: "POST",
			body: { email: "sam@example.test", type: "email-verification" },
		},
	);
	expect(await screen.findByText(/New code requested/)).toBeDefined();
	expect(resend).toHaveProperty("disabled", true);
	time.mockRestore();
	await user.click(codeInput);
	await user.type(codeInput, "01x2");
	expect(codeInput).toHaveProperty("value", "012");
	await user.paste("345");
	await user.click(screen.getByRole("button", { name: "Verify email" }));
	await waitFor(() => expect(onVerified).toHaveBeenCalledOnce());
	expect(mocks.verify).toHaveBeenCalledWith("/email-otp/verify-email", {
		method: "POST",
		body: { email: "sam@example.test", otp: "012345" },
	});
});
