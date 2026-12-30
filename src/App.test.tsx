// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import App from "./App";

const mock = vi.hoisted(() => ({
	pending: false,
	user: null as { id: string; email: string; name: string } | null,
}));
vi.mock("@/lib/auth-client", () => ({
	auth: {
		useSession: () => ({
			data: mock.user ? { user: mock.user } : null,
			isPending: mock.pending,
		}),
	},
	api: (path: string) =>
		Promise.resolve(
			path === "account"
				? {
						status: "active",
						role: "student",
						displayName: "Synthetic Student",
					}
				: [],
		),
	ApiError: class extends Error {},
}));
afterEach(() => {
	cleanup();
	mock.pending = false;
	mock.user = null;
	history.replaceState(null, "", "/");
});
test.each([
	["/sign-in", "Sign in"],
	["/sign-up", "Create account"],
	["/recover", "Forgot password"],
])("%s opens its own auth form", (path, title) => {
	history.replaceState(null, "", path);
	render(<App />);
	expect(screen.getByRole("heading", { name: title })).toBeDefined();
	expect(screen.getByLabelText("Email")).toBeDefined();
	expect(Boolean(screen.queryByLabelText("Password"))).toBe(
		path !== "/recover",
	);
});

test("keeps the auth form mounted during a background session check", () => {
	const { rerender } = render(<App />);
	const email = screen.getByLabelText("Email");
	mock.pending = true;
	rerender(<App />);
	expect(screen.getByLabelText("Email")).toBe(email);
});

test.each(["/dashboard", "/account/settings", "/organization/settings"])(
	"a signed-out visitor opening %s is sent to sign-in",
	async (path) => {
		history.replaceState(null, "", path);
		render(<App />);
		expect(
			await screen.findByRole("heading", { name: "Sign in" }),
		).toBeDefined();
		expect(location.pathname).toBe("/sign-in");
	},
);

test("an expired session removes the signed-in dashboard", async () => {
	history.replaceState(null, "", "/dashboard");
	mock.user = {
		id: "synthetic-student",
		email: "sam@example.test",
		name: "Synthetic Student",
	};
	const { rerender } = render(<App />);
	await screen.findByRole(
		"heading",
		{ name: "Welcome, Synthetic Student" },
		{ timeout: 4_000 },
	);
	mock.user = null;
	rerender(<App />);
	await screen.findByRole("heading", { name: "Sign in" });
	await waitFor(() => expect(location.pathname).toBe("/sign-in"));
	expect(
		screen.queryByRole("heading", { name: "Welcome, Synthetic Student" }),
	).toBeNull();
});

test("a signed-out invite survives account creation and sign-in", async () => {
	history.replaceState(null, "", "/classes/join?code=DEMO3401&fbclid=x");
	const view = render(<App />);
	await waitFor(() => expect(location.pathname).toBe("/sign-in"));
	view.unmount();
	history.replaceState(null, "", "/sign-up");
	mock.user = { id: "invite", name: "Student", email: "invite@example.test" };
	render(<App />);
	await waitFor(() =>
		expect(location.pathname + location.search).toBe(
			"/classes/join?code=DEMO3401",
		),
	);
});
