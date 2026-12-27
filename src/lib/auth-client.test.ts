import { afterEach, expect, test, vi } from "vitest";

const { getSession } = vi.hoisted(() => ({ getSession: vi.fn() }));
vi.mock("@neon/auth", () => ({
	createAuthClient: () => ({ getSession }),
}));
vi.mock("@neon/auth/react/adapters", () => ({
	BetterAuthReactAdapter: () => ({}),
}));

afterEach(() => {
	vi.useRealTimers();
	vi.unstubAllEnvs();
	vi.unstubAllGlobals();
	vi.resetModules();
});

test("uses Retry-After for a 429 and holds retries for that account and endpoint", async () => {
	vi.stubEnv("VITE_NEON_AUTH_URL", "https://auth.example.test");
	vi.useFakeTimers();
	getSession.mockResolvedValue({
		data: { user: { id: "manager" }, session: { token: "fixture" } },
	});
	const fetch = vi
		.fn()
		.mockResolvedValueOnce(
			new Response(null, { status: 429, headers: { "Retry-After": "10" } }),
		)
		.mockResolvedValue(new Response(null, { status: 204 }));
	vi.stubGlobal("fetch", fetch);
	const { api } = await import("./auth-client");

	await expect(api("organization/invitations", "POST")).rejects.toMatchObject({
		status: 429,
		retryAfter: 10,
		message: "Too many requests. Try again in 10 seconds.",
	});
	vi.advanceTimersByTime(9000);
	await expect(api("organization/invitations", "POST")).rejects.toMatchObject({
		status: 429,
		retryAfter: 1,
		message: "Too many requests. Try again in 1 second.",
	});
	expect(fetch).toHaveBeenCalledTimes(1);
	await api("organization/members");
	expect(fetch).toHaveBeenCalledTimes(2);
	vi.advanceTimersByTime(1000);
	await api("organization/invitations", "POST");
	expect(fetch).toHaveBeenCalledTimes(3);
});

test("shows a rate-limit message when Retry-After is unavailable", async () => {
	vi.stubEnv("VITE_NEON_AUTH_URL", "https://auth.example.test");
	getSession.mockResolvedValue({
		data: { user: { id: "teacher" }, session: { token: "fixture" } },
	});
	vi.stubGlobal(
		"fetch",
		vi.fn().mockResolvedValue(new Response(null, { status: 429 })),
	);
	const { api } = await import("./auth-client");
	await expect(api("classes/join", "POST")).rejects.toMatchObject({
		status: 429,
		message: "Too many requests. Wait a moment and try again.",
	});
});

test("shows the reason for an unavailable invitation email", async () => {
	vi.stubEnv("VITE_NEON_AUTH_URL", "https://auth.example.test");
	getSession.mockResolvedValue({
		data: { user: { id: "manager" }, session: { token: "fixture" } },
	});
	const detail =
		"The email provider could not deliver the invitation. Try sending it again.";
	vi.stubGlobal(
		"fetch",
		vi.fn().mockResolvedValue(Response.json({ detail }, { status: 503 })),
	);
	const { api } = await import("./auth-client");
	await expect(api("organization/invitations", "POST")).rejects.toMatchObject({
		status: 503,
		message: detail,
	});
});
