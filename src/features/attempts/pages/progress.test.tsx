// @vitest-environment jsdom

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { Notifications } from "@/components/shared/notifications";
import { AuthProvider } from "@/contexts/auth-context";

import { Dashboard } from "@/features/dashboard";
import { ApiError } from "@/lib/auth-client";
import { mocks } from "@/test/auth-client-fixture";

vi.mock("@/lib/auth-client", async () => {
	const { authClientMock } = await import("@/test/auth-client-fixture");
	return {
		...authClientMock,
		auth: {
			...authClientMock.auth,
			useSession: () => ({
				data: { user: { id: "student-a" } },
				isPending: false,
			}),
		},
	};
});

const id = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
const row = {
	attemptId: id,
	moduleTitle: "Hot work",
	kind: "corrective_retry",
	passOrRetry: "retry",
	overallRating: 2.5,
	startedAt: "2026-12-14T10:00:00Z",
	completedAt: "2026-12-14T10:05:00Z",
	receivedAt: "2026-12-16T10:05:00Z",
};
function open(
	path: string,
	respond: (path: string) => unknown,
	role = "student",
) {
	history.replaceState(null, "", path);
	mocks.api.mockImplementation(async (path: string) =>
		path === "account"
			? { status: "active", role, displayName: "Learner" }
			: path.startsWith("attempts")
				? respond(path)
				: [],
	);
	const cache = new QueryClient({
		defaultOptions: { queries: { retry: false } },
	});
	render(
		<QueryClientProvider client={cache}>
			<Notifications>
				<AuthProvider>
					<Dashboard name="Learner" />
				</AuthProvider>
			</Notifications>
		</QueryClientProvider>,
	);
	return cache;
}
test("lists confirmed attempts and opens saved feedback with the same offset", async () => {
	open("/progress?offset=10&limit=10", (path) =>
		path === "attempts?offset=10&limit=10"
			? { items: [row], total: 11, offset: 10, limit: 10 }
			: {
					...row,
					retryOfId: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
					assessment: {
						area_ratings: { risk_assessment: 1 },
						unmet_conditions: {
							overall_below_three: true,
							areas: ["risk_assessment"],
						},
						items: [
							{
								stage: "initial",
								label: "Discovery",
								area: "risk_assessment",
								earned: 0,
								possible: 1,
								feedback: "Missed hazard.",
							},
						],
					},
				},
	);
	const link = await screen.findByRole("link", { name: /Hot work/ });
	expect(screen.getByText("Corrective retry")).toBeTruthy();
	expect(screen.getByText("2.50 / 4.00")).toBeTruthy();
	await userEvent.click(link);
	expect(await screen.findByText("Missed hazard.")).toBeTruthy();
	expect(
		screen.getByRole("link", { name: /Previous attempt/ }).getAttribute("href"),
	).toContain("dddddddd");
	expect(location.search).toBe("?offset=10&limit=10");
	history.back();
	expect(await screen.findByRole("link", { name: /Hot work/ })).toBeTruthy();
});
test.each([403, 404])("hides unavailable attempts (%i)", async (status) => {
	open(`/progress/attempts/${id}`, () => {
		throw new ApiError(status);
	});
	expect(await screen.findByText("Attempt unavailable")).toBeTruthy();
});
test("retries a failed list and shows an empty state", async () => {
	let first = true;
	open("/progress", () => {
		if (first) {
			first = false;
			throw new Error("offline");
		}
		return { items: [], total: 0, offset: 0, limit: 10 };
	});
	await userEvent.click(await screen.findByRole("button", { name: "Retry" }));
	expect(await screen.findByText("No synced attempts yet")).toBeTruthy();
});
test.each(["teacher", "organization_moderator"])(
	"denies %s deep links",
	async (role) => {
		const read = vi.fn();
		open(`/progress/attempts/${id}`, read, role);
		await waitFor(() =>
			expect(
				screen.getByRole("heading", { name: "Access Denied" }),
			).toBeTruthy(),
		);
		expect(read).not.toHaveBeenCalled();
	},
);

test.each([
	["initial", "Initial attempt"],
	["independent_check", "Independent check"],
])("distinguishes %s from its outcome", async (kind, name) => {
	const cache = open("/progress", () => ({
		items: [{ ...row, kind, passOrRetry: "pass", overallRating: 4 }],
		total: 1,
		offset: 0,
		limit: 10,
	}));
	expect(await screen.findByText(name)).toBeTruthy();
	expect(screen.getByText("Pass")).toBeTruthy();
	expect(
		cache.getQueryData(["attempts", "student-a", "list", 0, 10]),
	).toBeDefined();
	expect(
		cache.getQueryData(["attempts", "student-b", "list", 0, 10]),
	).toBeUndefined();
});
test("shows loading while history is pending", async () => {
	open("/progress", () => new Promise(() => {}));
	expect(await screen.findByText("Loading attempts…")).toBeTruthy();
});

test("changes pages on the same path and clears history on logout", async () => {
	const cache = open("/progress", (path) => {
		const second = path.includes("offset=10");
		return {
			items: [
				{
					...row,
					moduleTitle: second ? "Earlier practice" : "Recent practice",
				},
			],
			offset: second ? 10 : 0,
			limit: 10,
			total: 11,
		};
	});
	mocks.logout.mockResolvedValue({ error: null });
	const user = userEvent.setup();
	await screen.findByRole("link", { name: /Recent practice/ });
	await user.click(screen.getByRole("button", { name: "Next page" }));
	await screen.findByRole("link", { name: /Earlier practice/ });
	expect(location.search).toBe("?offset=10&limit=10");
	history.back();
	await screen.findByRole("link", { name: /Recent practice/ });
	await user.click(screen.getByRole("button", { name: "Account menu" }));
	await user.click(await screen.findByRole("menuitem", { name: "Sign out" }));
	await waitFor(() => expect(location.pathname).toBe("/sign-in"));
	expect(cache.getQueriesData({ queryKey: ["attempts"] })).toHaveLength(0);
});
