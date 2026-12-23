// @vitest-environment jsdom
import {
	act,
	cleanup,
	fireEvent,
	render,
	screen,
	waitFor,
} from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { MobileAuthorization } from "./mobile-authorization";
import { MobileCallback } from "./mobile-callback";

const mocks = vi.hoisted(() => ({ fetch: vi.fn(), navigate: vi.fn() }));
vi.mock("@/contexts/auth-context", async (importOriginal) => ({
	...(await importOriginal<typeof import("@/contexts/auth-context")>()),
	useAuth: () => ({ user: { email: "student@example.test" } }),
}));
vi.mock("@/lib/auth-client", () => ({
	auth: { $fetch: mocks.fetch },
	navigateOAuth: mocks.navigate,
}));

afterEach(() => {
	cleanup();
	history.replaceState(null, "", "/");
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
	vi.useRealTimers();
	vi.resetAllMocks();
});

test.each([
	["Continue to app", true],
	["Decline", false],
])(
	"consent sends the existing decision when the student chooses %s",
	async (label, accept) => {
		const query =
			"scope=openid&resource=https%3A%2F%2Fapi.example.test&redirect_uri=https%3A%2F%2Fapp.example.test";
		history.replaceState(null, "", `/mobile/consent?${query}`);
		const url = "https://app.example.test/mobile/callback?state=fixture";
		mocks.fetch.mockResolvedValue({ data: { url } });
		render(<MobileAuthorization />);

		expect(screen.getByText(/student@example.test/)).toBeDefined();
		expect(
			screen.queryByText(/openid|api\.example\.test|app\.example\.test/),
		).toBeNull();
		fireEvent.click(screen.getByRole("button", { name: label }));
		expect(mocks.fetch).toHaveBeenCalledExactlyOnceWith("/oauth2/consent", {
			method: "POST",
			body: { accept, oauth_query: query },
		});
		await waitFor(() => expect(mocks.navigate).toHaveBeenCalledWith(url));
	},
);

test("Android callback stops waiting and retries only after a tap", () => {
	vi.useFakeTimers();
	vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Android Chrome/130");
	const callback = {
		protocol: "https:",
		host: "app.example.test",
		pathname: "/mobile/callback",
		search: "?code=fixture&state=fixture",
		href: "",
	};
	vi.stubGlobal("location", callback);
	render(<MobileCallback />);

	expect(
		screen.getByRole("heading", { name: "Opening Safety First…" }),
	).toBeDefined();
	act(() => vi.advanceTimersByTime(1800));
	expect(callback.href).toBe("");
	fireEvent.click(screen.getByRole("button", { name: "Open Safety First" }));
	expect(callback.href).toBe(
		"intent://app.example.test/mobile/callback?code=fixture&state=fixture#Intent;scheme=https;package=dev.ligtas.safetyfirst.authdebug;end",
	);
	act(() => vi.advanceTimersByTime(1800));
	expect(
		screen.getByRole("button", { name: "Open Safety First" }),
	).toBeDefined();
});

test("desktop callback shows manual recovery without attempting navigation", () => {
	render(<MobileCallback />);
	expect(
		screen.getByRole("heading", { name: "Return to Safety First" }),
	).toBeDefined();
	expect(
		screen.queryByRole("button", { name: "Open Safety First" }),
	).toBeNull();
});

test("an expired mobile request explains how to restart", async () => {
	history.replaceState(null, "", "/mobile/login?state=fixture");
	mocks.fetch.mockRejectedValue(
		Object.assign(new Error("HTTP 400"), { status: 400 }),
	);
	render(<MobileAuthorization />);
	fireEvent.click(screen.getByRole("button", { name: "Continue to app" }));
	await screen.findByText(/start sign-in again/i);
	expect(mocks.navigate).not.toHaveBeenCalled();
});
