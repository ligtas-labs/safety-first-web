// @vitest-environment jsdom

import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test, vi } from "vitest";
import { mocks } from "@/test/auth-client-fixture";
import { renderAuth } from "@/test/render-auth";
import { InvitationPage } from "./invitation-page";

vi.mock(
	"@/lib/auth-client",
	async () => (await import("@/test/auth-client-fixture")).authClientMock,
);

afterEach(() => vi.unstubAllGlobals());

test("an invitation pre-fills the email and requires a verification code after password setup", async () => {
	const token = "AB".repeat(32);
	history.replaceState(null, "", `/invite#token=${token}`);
	const fetch = vi.fn().mockResolvedValue(
		Response.json({
			email: "teacher@example.test",
			organizationName: "Sample School",
			role: "teacher",
			accepted: false,
		}),
	);
	vi.stubGlobal("fetch", fetch);
	mocks.signup.mockResolvedValue({ error: null });
	mocks.verify.mockResolvedValue({ error: null });
	const user = userEvent.setup();
	renderAuth(<InvitationPage />);

	await screen.findByRole("heading", { name: /invited/ });
	expect(screen.getByText(/Join Sample School as a teacher/)).toBeDefined();
	const email = screen.getByLabelText("Email");
	expect(email).toHaveProperty("value", "teacher@example.test");
	expect(email).toHaveProperty("readOnly", true);
	expect(screen.queryByRole("radio")).toBeNull();
	expect(fetch).toHaveBeenCalledWith(
		expect.stringMatching(/\/api\/organization\/invitations\/preview$/),
		expect.objectContaining({
			body: JSON.stringify({ token }),
		}),
	);
	await user.type(screen.getByLabelText(/^Password$/), "teacher-pass123");
	await user.type(
		screen.getByLabelText(/^Confirm password$/i),
		"teacher-pass123",
	);
	await user.click(
		screen.getByRole("button", { name: "Send verification code" }),
	);
	expect(mocks.signup).toHaveBeenCalledWith(
		expect.objectContaining({
			email: "teacher@example.test",
			password: "teacher-pass123",
			callbackURL: expect.stringMatching(/\/sign-in$/),
		}),
	);
	await user.type(await screen.findByLabelText("Verification code"), "123456");
	await user.click(screen.getByRole("button", { name: "Verify email" }));
	await screen.findByText("Email verified. You can now sign in.");
	expect(mocks.verify).toHaveBeenCalledWith("/email-otp/verify-email", {
		method: "POST",
		body: { email: "teacher@example.test", otp: "123456" },
	});
	expect(screen.getByLabelText("Email")).toHaveProperty(
		"value",
		"teacher@example.test",
	);
});

test("an invalid invitation never opens account setup", () => {
	history.replaceState(null, "", "/invite#token=invalid");
	const fetch = vi.fn();
	vi.stubGlobal("fetch", fetch);
	renderAuth(<InvitationPage />);
	expect(
		screen.getByRole("heading", { name: "Invitation unavailable" }),
	).toBeDefined();
	expect(screen.queryByLabelText("Email")).toBeNull();
	expect(fetch).not.toHaveBeenCalled();
});
