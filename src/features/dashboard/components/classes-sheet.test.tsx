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
				name: role === "student" ? "Student dashboard" : "Teacher dashboard",
			}),
		).toBeDefined();
		if (role === "student") {
			expect(screen.getByRole("heading", { name: "My classes" })).toBeDefined();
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
			within(screen.getByRole("region", { name: "Account details" })).getByText(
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
