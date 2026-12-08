// @vitest-environment jsdom

import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { mocks } from "@/test/auth-client-fixture";
import { renderAuth } from "@/test/render-auth";
import { SignIn } from "./sign-in";

vi.mock(
	"@/lib/auth-client",
	async () => (await import("@/test/auth-client-fixture")).authClientMock,
);

test("an expired recovery link displays the provider error", async () => {
	history.replaceState(null, "", "/reset-password?token=expired-fixture");
	mocks.reset.mockResolvedValue({ error: { message: "Link expired" } });
	const user = userEvent.setup();
	renderAuth(<SignIn reset />);
	await user.type(screen.getByLabelText("Password"), "replacement123");
	await user.click(screen.getByRole("button", { name: "Set new password" }));
	expect(await screen.findByText("Link expired")).toBeDefined();
});
test("requests recovery without exposing account existence", async () => {
	const user = userEvent.setup();
	mocks.recover.mockResolvedValue({ error: null });
	renderAuth(<SignIn initialMode="recover" />);
	await user.type(screen.getByLabelText("Email"), "sam@example.test");
	await user.click(screen.getByRole("button", { name: "Forgot password" }));
	expect(
		await screen.findByText(/If the address has an account/),
	).toBeDefined();
});
test("shows a recovery service error and allows another request", async () => {
	const user = userEvent.setup();
	mocks.recover
		.mockResolvedValueOnce({
			error: { message: "Recovery is temporarily unavailable." },
		})
		.mockResolvedValueOnce({ error: null });
	renderAuth(<SignIn initialMode="recover" />);
	await user.type(screen.getByLabelText("Email"), "sam@example.test");
	const submit = screen.getByRole("button", { name: "Forgot password" });
	await user.click(submit);
	expect((await screen.findByRole("alert")).textContent).toBe(
		"Recovery is temporarily unavailable.",
	);
	await user.click(submit);
	expect(
		await screen.findByText(/If the address has an account/),
	).toBeDefined();
});
