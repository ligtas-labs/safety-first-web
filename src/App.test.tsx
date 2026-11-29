// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import App from "./App";

const mock = vi.hoisted(() => ({ pending: false }));
vi.mock("@/lib/auth-client", () => ({
	auth: { useSession: () => ({ data: null, isPending: mock.pending }) },
	ApiError: class extends Error {},
}));
afterEach(() => {
	cleanup();
	mock.pending = false;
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
