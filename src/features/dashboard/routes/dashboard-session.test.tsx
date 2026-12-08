// @vitest-environment jsdom

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { AuthProvider } from "@/contexts/auth-context";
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
	mocks.logout.mockResolvedValue({ error: null });
	const cache = new QueryClient();
	render(
		<QueryClientProvider client={cache}>
			<AuthProvider>
				<Dashboard name="Sample Student" />
			</AuthProvider>
		</QueryClientProvider>,
	);
	await screen.findByRole("heading", { name: "Student dashboard" });
	expect(cache.getQueryData(["account"])).toBeDefined();
	const user = userEvent.setup();
	await user.click(screen.getByRole("button", { name: "Account menu" }));
	await user.click(await screen.findByRole("menuitem", { name: "Sign out" }));
	await waitFor(() => expect(location.pathname).toBe("/sign-in"));
	expect(cache.getQueryData(["account"])).toBeUndefined();
	expect(cache.getQueryData(["classes"])).toBeUndefined();
});

test.each(["classes", "organization/directory"])(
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
			[isClasses ? "classes" : "directory"],
			isClasses
				? [{ id: "private", name: "Private class", term: "Fall" }]
				: {
						organization: { name: "Private school", description: "" },
						people: [],
						classes: [],
					},
		);
		mocks.api.mockImplementation(async (path) => {
			if (path === resource) throw new ApiError(403);
			if (path.startsWith("courses/catalog?")) return catalogFixture(path, []);
			return {
				status: "active",
				role: "teacher",
				organization: { isManager: true },
			};
		});
		render(
			<QueryClientProvider client={cache}>
				<AuthProvider>
					<Dashboard name="Casey" />
				</AuthProvider>
			</QueryClientProvider>,
		);
		expect((await screen.findByRole("alert")).textContent).toContain(
			isClasses ? "access to this class" : "access to this page",
		);
		await waitFor(() =>
			expect(
				cache.getQueryData([isClasses ? "classes" : "directory"]),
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
	cache.setQueryData(["directory"], { private: true });
	mocks.api.mockRejectedValue(new ApiError(401));
	mocks.logout.mockRejectedValue(new Error("Offline"));
	render(
		<QueryClientProvider client={cache}>
			<AuthProvider>
				<Dashboard name="Casey" />
			</AuthProvider>
		</QueryClientProvider>,
	);
	await waitFor(() => expect(location.pathname).toBe("/sign-in"));
	expect(history.state.sessionExpired).toBe(true);
	expect(cache.getQueryData(["directory"])).toBeUndefined();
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
			<AuthProvider>
				<Dashboard name="Casey" />
			</AuthProvider>
		</QueryClientProvider>,
	);
	await waitFor(() => expect(location.pathname).toBe("/sign-in"));
	expect(cache.getQueryData([key])).toBeUndefined();
});
