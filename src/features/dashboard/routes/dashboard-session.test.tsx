// @vitest-environment jsdom

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { Notifications } from "@/components/shared/notifications";
import { AuthProvider } from "@/contexts/auth-context";
import {
	rememberInvite,
	takeInvite,
} from "@/features/classes/utils/class-invite-link";
import { catalogFixture } from "@/features/courses/test/catalog-fixture";
import { Dashboard } from "@/features/dashboard";
import { ApiError } from "@/lib/auth-client";
import { mocks } from "@/test/auth-client-fixture";

vi.mock(
	"@/lib/auth-client",
	async () => (await import("@/test/auth-client-fixture")).authClientMock,
);

test("signing out clears private query data and returns to the sign-in route", async () => {
	mocks.api.mockImplementation(async (path) =>
		path === "account"
			? { status: "active", role: "student", displayName: "Sample Student" }
			: [],
	);
	rememberInvite("?code=OLD");
	mocks.logout.mockResolvedValue({ error: null });
	const cache = new QueryClient();
	render(
		<QueryClientProvider client={cache}>
			<Notifications>
				<AuthProvider>
					<Dashboard name="Sample Student" />
				</AuthProvider>
			</Notifications>
		</QueryClientProvider>,
	);
	await screen.findByRole("heading", { name: "Welcome, Sample Student" });
	expect(cache.getQueryData(["account"])).toBeDefined();
	const user = userEvent.setup();
	await user.click(screen.getByRole("button", { name: "Account menu" }));
	await user.click(await screen.findByRole("menuitem", { name: "Sign out" }));
	await waitFor(() => expect(location.pathname).toBe("/sign-in"));
	expect(takeInvite()).toBeNull();
	expect(cache.getQueryData(["account"])).toBeUndefined();
	expect(cache.getQueryData(["classes"])).toBeUndefined();
});

test.each(["classes", "organization/details"])(
	"hides cached records after %s access is revoked",
	async (resource) => {
		const cache = new QueryClient({
			defaultOptions: { queries: { retry: false } },
		});
		const isClasses = resource === "classes";
		history.replaceState(
			null,
			"",
			isClasses ? "/classes/private" : "/organization/settings",
		);
		cache.setQueryData(
			[isClasses ? "classes" : "organization-details"],
			isClasses
				? [{ id: "private", name: "Private class", term: "Fall" }]
				: {
						id: "private",
						name: "Private school",
						description: "",
					},
		);
		mocks.api.mockImplementation(async (path) => {
			if (path === resource) throw new ApiError(403);
			if (path.startsWith("courses/catalog?")) return catalogFixture(path, []);
			return {
				status: "active",
				role: isClasses ? "teacher" : "organization_moderator",
				organization: { isManager: !isClasses },
			};
		});
		render(
			<QueryClientProvider client={cache}>
				<Notifications>
					<AuthProvider>
						<Dashboard name="Casey" />
					</AuthProvider>
				</Notifications>
			</QueryClientProvider>,
		);
		expect(
			await screen.findByText(
				isClasses ? /access to this class/ : /access to this page/,
			),
		).toBeDefined();
		await waitFor(() =>
			expect(
				cache.getQueryData([isClasses ? "classes" : "organization-details"]),
			).toBeUndefined(),
		);
		expect(mocks.logout).not.toHaveBeenCalled();
		if (isClasses) {
			await userEvent.click(
				screen.getByRole("button", { name: "Back to courses" }),
			);
			expect(location.pathname).toBe("/courses");
		}
		expect(screen.queryAllByText("Private class")).toHaveLength(0);
		expect(screen.queryByDisplayValue("Private school")).toBeNull();
	},
);

test("an expired API session clears protected data and redirects to sign-in", async () => {
	history.replaceState(null, "", "/classes/class-1");
	const cache = new QueryClient({
		defaultOptions: { queries: { retry: false } },
	});
	cache.setQueryData(["organization-details"], { private: true });
	mocks.api.mockRejectedValue(new ApiError(401));
	mocks.logout.mockRejectedValue(new Error("Offline"));
	render(
		<QueryClientProvider client={cache}>
			<Notifications>
				<AuthProvider>
					<Dashboard name="Casey" />
				</AuthProvider>
			</Notifications>
		</QueryClientProvider>,
	);
	await waitFor(() => expect(location.pathname).toBe("/sign-in"));
	expect(history.state.sessionExpired).toBe(true);
	expect(cache.getQueryData(["organization-details"])).toBeUndefined();
});

test.each([
	["courses/catalog?offset=0&limit=10", "/courses", "courseCatalog"],
	["classes?archived=true", "/archived-classes", "archivedClasses"],
])("handles an expired session from %s", async (resource, route, key) => {
	mocks.logout.mockResolvedValue({});
	history.replaceState(null, "", route);
	const cache = new QueryClient({
		defaultOptions: { queries: { retry: false } },
	});
	cache.setQueryData([key], []);
	mocks.api.mockImplementation(async (path) => {
		if (path === resource) throw new ApiError(401);
		if (path === "account")
			return {
				status: "active",
				role: "teacher",
				organization: { name: "School" },
			};
		return [];
	});
	render(
		<QueryClientProvider client={cache}>
			<Notifications>
				<AuthProvider>
					<Dashboard name="Casey" />
				</AuthProvider>
			</Notifications>
		</QueryClientProvider>,
	);
	await waitFor(() => expect(location.pathname).toBe("/sign-in"));
	expect(cache.getQueryData([key])).toBeUndefined();
});

test("superadmins land in Organization Management and open profile settings from the avatar", async () => {
	history.replaceState(null, "", "/dashboard");
	mocks.api.mockImplementation(async (path) => {
		if (path === "account") return { status: "platformAdmin" };
		if (path === "organization/catalog?offset=0&limit=10") {
			return {
				items: [
					{
						id: "school",
						name: "Sample school",
						description: "",
						disabledAt: null,
						activeTeachers: 3,
						activeStudents: 12,
						createdAt: "2026-12-11T00:00:00Z",
						managers: [{ id: "manager", name: "Sample Manager" }],
					},
					{
						id: "unassigned",
						name: "Unassigned school",
						description: "",
						disabledAt: null,
						activeTeachers: 0,
						activeStudents: 0,
						createdAt: "2026-12-11T00:00:00Z",
						managers: [],
					},
				],
				total: 11,
				offset: 0,
				limit: 10,
			};
		}
		if (path === "organization/catalog?offset=10&limit=10") {
			return {
				items: [
					{
						id: "other",
						name: "Second school",
						description: "",
						disabledAt: "2026-12-10",
						activeTeachers: 0,
						activeStudents: 0,
						createdAt: "2026-12-11T00:00:00Z",
						managers: [],
					},
				],
				total: 11,
				offset: 10,
				limit: 10,
			};
		}
		if (path === "organization/manager-invitations?offset=0&limit=10") {
			return {
				items: [
					{
						id: "invite",
						email: "manager@example.test",
						organizationId: "school",
						organizationName: "Sample school",
						organizationDisabled: false,
						expiresAt: "2026-12-20T12:00:00Z",
						sentAt: "2026-12-17T12:00:00Z",
						deliveryFailed: false,
						status: "pending",
					},
				],
				offset: 0,
				limit: 10,
				total: 1,
			};
		}
		return [];
	});
	const cache = new QueryClient();
	render(
		<QueryClientProvider client={cache}>
			<Notifications>
				<AuthProvider>
					<Dashboard name="Platform Admin" email="admin@example.test" />
				</AuthProvider>
			</Notifications>
		</QueryClientProvider>,
	);

	await screen.findByRole("heading", { name: "Organization Management" });
	await waitFor(() => expect(location.pathname).toBe("/organizations"));
	const schoolRow = within(
		await screen.findByRole("row", { name: /Sample school/ }),
	);
	expect(screen.getByText("Sample Manager")).toBeTruthy();
	expect(schoolRow.getByText("teachers").textContent).toBe("3 teachers");
	expect(schoolRow.getByText("students").textContent).toBe("12 students");
	expect(
		schoolRow.getByRole("button", { name: "Actions for Sample school" }),
	).toBeDefined();
	expect(
		screen.getAllByRole("link", { name: "Organization Management" }).length,
	).toBeGreaterThan(0);
	expect(screen.queryByRole("link", { name: "My Classes" })).toBeNull();
	expect(mocks.api).not.toHaveBeenCalledWith("account/organizations");
	const user = userEvent.setup();
	await user.click(
		screen.getByRole("button", {
			name: "Actions for Unassigned school",
		}),
	);
	await user.click(
		await screen.findByRole("menuitem", {
			name: "Invite Organization Moderator",
		}),
	);
	await screen.findByRole("dialog", { name: "Invite Organization Moderator" });
	expect(screen.getByRole("button", { name: "Send invitation" })).toBeDefined();
	await user.click(screen.getByRole("button", { name: "Close" }));
	await user.click(screen.getByRole("button", { name: "Next page" }));
	await screen.findByRole("rowheader", { name: "Second school" });
	expect(
		screen.getByRole("button", {
			name: "Actions for Second school",
		}),
	).toBeTruthy();
	await user.click(screen.getByRole("link", { name: "Invitations" }));
	await screen.findByRole("heading", { name: "Invitations" });
	expect(location.pathname).toBe("/invitations");
	expect(
		within(screen.getByRole("navigation", { name: "Breadcrumb" }))
			.getByRole("link", { name: "Organization Management" })
			.getAttribute("href"),
	).toBe("/organizations");
	await screen.findByRole("heading", { name: "manager@example.test" });
	expect(
		screen.getByRole("button", {
			name: "Revoke invitation for manager@example.test",
		}),
	).toBeTruthy();
	await user.click(screen.getByRole("button", { name: "Account menu" }));
	await user.click(await screen.findByRole("menuitem", { name: "Profile" }));
	await screen.findByRole("heading", { name: "Account Settings" });
	expect(screen.getByDisplayValue("Platform Admin")).toBeTruthy();
	expect(screen.getByText("admin@example.test")).toBeTruthy();
});

function renderInvite(role: string, search: string, status = "active") {
	history.replaceState(null, "", `/classes/join${search}`);
	const cache = new QueryClient();
	mocks.api.mockImplementation(async (path) =>
		path === "account"
			? { role, status }
			: path === "classes/join"
				? { status: "pending" }
				: [],
	);
	render(
		<QueryClientProvider client={cache}>
			<AuthProvider>
				<Dashboard name="Casey" />
			</AuthProvider>
		</QueryClientProvider>,
	);
	return cache;
}
test.each(["teacher", "organization_moderator"])(
	"an invite gives %s a student-only notice",
	async (role) => {
		renderInvite(role, "?code=DEMO3401");
		expect(await screen.findByText(/only students/i)).toBeDefined();
		expect(screen.queryByRole("dialog")).toBeNull();
	},
);
test("invalid links offer recovery", async () => {
	renderInvite("student", "?code=+");
	expect(await screen.findByText(/invalid class invite/i)).toBeDefined();
});
test("onboarding restores an editable invite without submitting it", async () => {
	const cache = renderInvite("student", "?code=DEMO3401", "needsOnboarding");
	await screen.findByRole("heading", { name: "Choose Your Organization" });
	cache.setQueryData(["account"], { role: "student", status: "active" });
	const code = await screen.findByRole("textbox", { name: "Class code" });
	expect(code).toHaveProperty("value", "DEMO3401");
	expect(mocks.api.mock.calls.some(([path]) => path === "classes/join")).toBe(
		false,
	);
	await userEvent.clear(code);
	await userEvent.type(code, "DEMO3402");
	await userEvent.click(screen.getByRole("button", { name: "Request access" }));
	await waitFor(() => expect(location.pathname).toBe("/classes"));
	expect(mocks.api).toHaveBeenCalledWith("classes/join", "POST", {
		code: "DEMO3402",
	});
});

test("switching invitations replaces the code and cancel discards it", async () => {
	renderInvite("student", "?code=FIRST");
	await screen.findByDisplayValue("FIRST");
	act(() => {
		history.pushState(null, "", "/classes/join?code=SECOND");
		window.dispatchEvent(new PopStateEvent("popstate"));
	});
	expect(await screen.findByDisplayValue("SECOND")).toBeDefined();
	await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
	expect(location.pathname).toBe("/classes");
	expect(location.search).toBe("");
	expect(mocks.api.mock.calls.some(([path]) => path === "classes/join")).toBe(
		false,
	);
});
