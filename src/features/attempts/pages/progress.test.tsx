// @vitest-environment jsdom

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { expect, test, vi } from "vitest";
import { Notifications } from "@/components/shared/notifications";
import { AuthProvider } from "@/contexts/auth-context";
import { Dashboard } from "@/features/dashboard";
import { ApiError } from "@/lib/auth-client";
import { mocks } from "@/test/auth-client-fixture";
import { AttemptProgress } from "./attempt-progress";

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
	clientAttemptId: id,
	moduleCode: "hot_work",
	scenarioVariantCode: "hot_work",
	scenarioVersionNo: 6,
	retryOfId: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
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
					worksheets: {
						initial: {
							identified: ["spark"],
							order: ["spark"],
							drafts: { spark: {} },
						},
						reassessment: { identified: [], order: [], drafts: {} },
					},
					assessment: {
						area_counts: { risk_assessment: 1 },
						area_points: { risk_assessment: 0 },
						area_percentages: { risk_assessment: 0 },
						overall_rating: 2.5,
						passes: false,
						status: "confirmed",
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
		screen.getByRole("link", { name: /Original attempt/ }).getAttribute("href"),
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
test.each([
	["/progress", "Loading attempts…"],
	[`/progress/attempts/${id}`, "Loading attempt…"],
])("shows a busy skeleton for %s", async (path, message) => {
	open(path, () => new Promise(() => {}));
	const status = (await screen.findByText(message)).closest('[role="status"]');
	expect(status?.getAttribute("aria-busy")).toBe("true");
	expect(status?.querySelector(".loading-skeleton")).toBeTruthy();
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

test.each(["/progress", `/progress/attempts/${id}`])(
	"reports invalid server data inline and in a toast for %s",
	async (path) => {
		open(path, () =>
			path === "/progress"
				? {
						items: [{ ...row, overallRating: 9 }],
						total: 1,
						limit: 10,
						offset: 0,
					}
				: {
						...row,
						assessment: {
							area_ratings: { risk: 9 },
							unmet_conditions: { areas: [] },
							items: [],
						},
					},
		);
		const message = "We couldn’t verify the practice data. Try again.";
		expect((await screen.findByRole("alert")).textContent).toContain(message);
		await waitFor(() => expect(screen.getAllByText(message)).toHaveLength(2));
		expect(screen.queryByText("Hot work")).toBeNull();
		expect(screen.getByRole("button", { name: "Retry" })).toBeTruthy();
	},
);
test.each([
	"/progress?offset=-1",
	"/progress?limit=51",
	"/progress/attempts/bad-id",
])(
	"recovers from invalid links without requesting attempts at %s",
	async (path) => {
		const read = vi.fn(() => ({ items: [], total: 0, offset: 0, limit: 10 }));
		open(path, read);
		await screen.findByRole("alert");
		expect(read).not.toHaveBeenCalled();
		await userEvent.click(
			screen.getByRole("link", { name: "Return to My Progress" }),
		);
		await screen.findByText("No synced attempts yet");
	},
);

test.each([null, id])(
	"server output contains only a loading state for %s",
	(attemptId) => {
		const html = renderToString(
			<AttemptProgress accountId="private-student" attemptId={attemptId} />,
		);
		expect(html).toContain("loading-skeleton");
		expect(html).not.toContain("private-student");
		expect(html).not.toContain(id);
		expect(mocks.api).not.toHaveBeenCalled();
	},
);

test("explains an essential miss despite a high Work at Height rating", async () => {
	const sheet = { identified: [], order: [], drafts: {} };
	open(`/progress/attempts/${id}`, () => ({
		...row,
		moduleTitle: "Work at Height",
		moduleCode: "work_at_height",
		scenarioVariantCode: "work_at_height",
		overallRating: 3.57,
		kind: "initial",
		retryOfId: null,
		worksheets: { initial: sheet, reassessment: sheet },
		assessment: {
			status: "confirmed",
			passes: false,
			overall_rating: 3.57,
			area_counts: { identification: 5 },
			area_points: { identification: 4 },
			area_percentages: { identification: 80 },
			area_ratings: { identification: 3 },
			unmet_conditions: { overall_below_three: false, areas: [] },
			items: [
				{
					stage: "initial",
					area: "identification",
					label: "Site inspection",
					earned: 0,
					possible: 1,
					essential: true,
				},
				{
					stage: "reassessment",
					area: "identification",
					label: "Updated inspection",
					earned: 1,
					possible: 1,
					essential: true,
				},
			],
		},
	}));
	expect(await screen.findByText("Essential requirement missed")).toBeTruthy();
	expect(screen.getByText("Initial feedback")).toBeTruthy();
	expect(screen.getByText("Reassessment feedback")).toBeTruthy();
});
