// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, expect, test, vi } from "vitest";
import { Dashboard } from "@/components/dashboard";
import { SignIn } from "@/components/sign-in";

const mocks = vi.hoisted(() => ({
	api: vi.fn(),
	signup: vi.fn(),
	verify: vi.fn(),
	signin: vi.fn(),
	recover: vi.fn(),
	reset: vi.fn(),
	logout: vi.fn(),
}));
vi.mock("@/lib/auth-client", () => ({
	api: mocks.api,
	ApiError: class extends Error {},
	auth: {
		signUp: { email: mocks.signup },
		signIn: { email: mocks.signin },
		$fetch: mocks.verify,
		requestPasswordReset: mocks.recover,
		resetPassword: mocks.reset,
		signOut: mocks.logout,
	},
}));
beforeAll(() => {
	if (!document.elementFromPoint)
		Object.defineProperty(document, "elementFromPoint", { value: () => null });
	if (!Element.prototype.getAnimations)
		Object.defineProperty(Element.prototype, "getAnimations", {
			configurable: true,
			value: () => [],
		});
});
afterEach(() => {
	cleanup();
	vi.resetAllMocks();
	history.replaceState(null, "", "/");
});
test("signup moves to verification and submits the emailed code for that address", async () => {
	const user = userEvent.setup();
	mocks.signup.mockResolvedValue({ error: null });
	mocks.verify.mockResolvedValue({ error: null });
	const onVerified = vi.fn();
	history.replaceState(null, "", "/mobile/login?state=fixture");
	render(
		<SignIn
			initialMode="signup"
			oauthQuery="state=fixture"
			onVerified={onVerified}
		/>,
	);
	await user.type(screen.getByLabelText("Email"), "sam@example.test");
	await user.type(screen.getByLabelText("Password"), "synthetic123");
	await user.click(screen.getByRole("button", { name: "Continue" }));
	await user.type(screen.getByLabelText("Display name"), "Sam");
	await user.click(
		screen.getByRole("button", { name: "Send verification code" }),
	);
	await user.type(await screen.findByLabelText("Verification code"), "123456");
	await user.click(screen.getByRole("button", { name: "Verify email" }));
	await waitFor(() => expect(onVerified).toHaveBeenCalledOnce());
	expect(mocks.verify).toHaveBeenCalledWith("/email-otp/verify-email", {
		method: "POST",
		body: { email: "sam@example.test", otp: "123456" },
	});
});
test("a failed sign-in displays the provider error", async () => {
	const user = userEvent.setup();
	mocks.signin.mockResolvedValue({ error: { message: "Invalid credentials" } });
	render(<SignIn />);
	await user.type(screen.getByLabelText("Email"), "sam@example.test");
	await user.type(screen.getByLabelText("Password"), "wrong");
	await user.click(screen.getByRole("button", { name: "Sign in" }));
	expect(await screen.findByText("Invalid credentials")).toBeDefined();
});
test("an expired recovery link displays the provider error", async () => {
	history.replaceState(null, "", "/reset-password?token=expired-fixture");
	mocks.reset.mockResolvedValue({ error: { message: "Link expired" } });
	const user = userEvent.setup();
	render(<SignIn reset />);
	await user.type(screen.getByLabelText("Password"), "replacement123");
	await user.click(screen.getByRole("button", { name: "Set new password" }));
	expect(await screen.findByText("Link expired")).toBeDefined();
});
test("requests recovery without exposing account existence", async () => {
	const user = userEvent.setup();
	mocks.recover.mockResolvedValue({ error: null });
	render(<SignIn initialMode="recover" />);
	await user.type(screen.getByLabelText("Email"), "sam@example.test");
	await user.click(screen.getByRole("button", { name: "Forgot password" }));
	expect(
		await screen.findByText(/If the address has an account/),
	).toBeDefined();
});
test.each(["student", "teacher"])(
	"active %s sees their role-specific class controls",
	async (role) => {
		mocks.api.mockImplementation(async (path) =>
			path === "account"
				? {
						status: "active",
						role,
						email: "user@example.test",
						displayName: "Casey",
						organization: { name: "School", isManager: false },
					}
				: [],
		);
		const cache = new QueryClient({
			defaultOptions: { queries: { retry: false } },
		});
		render(
			<QueryClientProvider client={cache}>
				<Dashboard name="Casey" />
			</QueryClientProvider>,
		);
		expect(
			await screen.findByRole("heading", {
				name: role === "student" ? "Student dashboard" : "Teacher dashboard",
			}),
		).toBeDefined();
		expect(
			screen.getByLabelText(role === "student" ? "Class code" : "Class name"),
		).toBeDefined();
		const user = userEvent.setup();
		await user.click(screen.getByRole("tab", { name: "Profile" }));
		await user.clear(await screen.findByLabelText("Display name"));
		await user.type(screen.getByLabelText("Display name"), "New name");
		await user.click(screen.getByRole("button", { name: "Save profile" }));
		await waitFor(() =>
			expect(mocks.api).toHaveBeenCalledWith("account", "PATCH", {
				displayName: "New name",
			}),
		);
	},
);

test("a teacher can see a generated class code again after reloading the dashboard", async () => {
	const classroom = { id: "class-1", name: "Site inspection", term: "Term 1" };
	mocks.api.mockImplementation(async (path) => {
		if (path === "account")
			return {
				id: "teacher-1",
				status: "active",
				role: "teacher",
				organization: { name: "School" },
			};
		if (path === "classes") return [classroom];
		if (path === "classes/class-1/join-code")
			return {
				id: classroom.id,
				joinCode: "DEMO3401",
				codeExpiresAt: new Date(Date.now() + 86400000).toISOString(),
			};
		throw new Error("Unexpected request");
	});
	const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
	const view = () => (
		<QueryClientProvider client={new QueryClient()}>
			<Dashboard name="Casey" />
		</QueryClientProvider>
	);
	try {
		const first = render(view());
		const user = userEvent.setup();
		await user.click(
			await screen.findByRole("button", { name: "Generate class code" }),
		);
		expect(await screen.findAllByText(/DEMO3401/)).toHaveLength(2);
		first.unmount();
		render(view());
		expect(await screen.findByText("DEMO3401")).toBeDefined();
	} finally {
		confirm.mockRestore();
		sessionStorage.clear();
	}
});
