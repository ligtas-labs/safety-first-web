// @vitest-environment jsdom

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { AuthProvider } from "@/contexts/auth-context";
import { Dashboard } from "@/features/dashboard";

import { mocks } from "@/test/auth-client-fixture";

vi.mock(
	"@/lib/auth-client",
	async () => (await import("@/test/auth-client-fixture")).authClientMock,
);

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
				<AuthProvider>
					<Dashboard name="Casey" />
				</AuthProvider>
			</QueryClientProvider>,
		);
		expect(
			await screen.findByRole("heading", {
				name: "Welcome, Casey",
			}),
		).toBeDefined();
		if (role === "student") {
			expect(screen.getByRole("heading", { name: "My Classes" })).toBeDefined();
		} else {
			expect(screen.getByRole("button", { name: "My Courses" })).toBeDefined();
			expect(
				screen.queryByRole("heading", { name: "Your classes" }),
			).toBeNull();
		}
		const user = userEvent.setup();
		expect(screen.queryByLabelText("Display name")).toBeNull();
		await user.click(screen.getByRole("button", { name: "Account menu" }));
		const menu = within(await screen.findByRole("menu"));
		expect(menu.getByText("user@example.test")).toBeDefined();
		expect(
			menu.getByText(role === "teacher" ? "Teacher" : "Student"),
		).toBeDefined();
		expect(
			screen.queryByRole("menuitem", { name: "Organization management" }),
		).toBeNull();
		await user.click(await screen.findByRole("menuitem", { name: "Profile" }));
		expect(location.pathname).toBe("/account/settings");
		const breadcrumb = within(
			screen.getByRole("navigation", { name: "Breadcrumb" }),
		);
		expect(
			breadcrumb.getByRole("link", { name: "Overview" }).getAttribute("href"),
		).toBe("/dashboard");
		expect(
			within(screen.getByRole("region", { name: "Account Details" })).getByText(
				"user@example.test",
			),
		).toBeDefined();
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

test("teachers can browse assigned courses and active or archived classes in separate sheets", async () => {
	mocks.api.mockImplementation(async (path) => {
		if (path === "account")
			return {
				status: "active",
				role: "teacher",
				organization: { name: "School" },
			};
		if (path === "courses")
			return [{ id: "assigned", title: "Assigned Safety Course" }];
		if (path === "classes")
			return [{ id: "active", name: "Active Class", term: "Term 1" }];
		if (path === "classes?archived=true")
			return [
				{
					id: "archived",
					name: "Archived Class",
					term: "Term 1",
					archived: true,
				},
			];
		return [];
	});
	const user = userEvent.setup();
	render(
		<QueryClientProvider client={new QueryClient()}>
			<AuthProvider>
				<Dashboard name="Casey" />
			</AuthProvider>
		</QueryClientProvider>,
	);
	await user.click(await screen.findByRole("button", { name: "My Courses" }));
	const courses = within(
		await screen.findByRole("complementary", { name: "My Courses" }),
	);
	expect(
		await courses.findByRole("link", { name: "Assigned Safety Course" }),
	).toBeDefined();

	expect(courses.queryByRole("searchbox")).toBeNull();
	await user.click(screen.getByRole("button", { name: "My Classes" }));
	const classes = within(
		await screen.findByRole("complementary", { name: "My Classes" }),
	);
	expect(
		await classes.findByRole("link", { name: /Active Class/ }),
	).toBeDefined();
	expect(
		await classes.findByRole("link", { name: /Archived Class/ }),
	).toBeDefined();
	expect(classes.queryByRole("searchbox")).toBeNull();
	expect(
		classes.getByRole("heading", { name: "Archived Classes" }),
	).toBeDefined();
	expect(
		screen.queryByRole("complementary", { name: "My Courses" }),
	).toBeNull();
	await user.click(classes.getByRole("button", { name: "View all classes" }));
	await screen.findByRole("heading", { name: "My Classes" });
	expect(location.pathname).toBe("/classes");
	await user.click(
		within(screen.getByRole("navigation", { name: "Class status" })).getByRole(
			"link",
			{ name: "Archived" },
		),
	);
	expect(location.pathname).toBe("/classes/archived");
	expect(
		await screen.findByRole("heading", { name: "Archived Class" }),
	).toBeDefined();
});
