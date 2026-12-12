// @vitest-environment jsdom

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { Notifications } from "@/components/shared/notifications";
import { AuthProvider } from "@/contexts/auth-context";
import { Dashboard } from "@/features/dashboard";

import { mocks } from "@/test/auth-client-fixture";

vi.mock(
	"@/lib/auth-client",
	async () => (await import("@/test/auth-client-fixture")).authClientMock,
);

test("a manager opens organization settings from the account menu without loading them on the dashboard", async () => {
	mocks.api.mockImplementation(async (path) => {
		if (path === "organization/invitations")
			throw new Error("Invitation email is unavailable.");
		if (path === "account")
			return {
				status: "active",
				role: "organization_moderator",
				organization: {
					name: "Central Philippine University",
					isManager: true,
				},
			};
		if (path === "organization/details")
			return {
				id: "school",
				name: "Central Philippine University",
				description: "Training",
			};
		if (path === "organization/activity")
			return {
				pendingRequests: 2,
				pendingInvitations: 1,
				activeTeachers: 3,
				activeStudents: 10,
			};
		if (path.startsWith("organization/members?"))
			return {
				items: [
					{
						id: "student",
						displayName: "Sample Student",
						email: "student@example.test",
						role: "student",
						isManager: false,
						disabled: false,
						suspended: false,
						joinedAt: "2026-12-11T00:00:00Z",
					},
				],
				offset: 0,
				limit: 10,
				total: 1,
			};
		return [];
	});
	render(
		<QueryClientProvider client={new QueryClient()}>
			<Notifications>
				<AuthProvider>
					<Dashboard name="Sample Teacher" />
				</AuthProvider>
			</Notifications>
		</QueryClientProvider>,
	);
	await screen.findByRole("heading", {
		name: "Welcome, Sample Teacher",
	});
	expect(
		await screen.findByRole("heading", {
			name: "Central Philippine University Activity",
		}),
	).toBeDefined();
	expect(
		await screen.findByText("Teacher requests awaiting review"),
	).toBeDefined();
	expect(mocks.api).not.toHaveBeenCalledWith("organization/details");
	const user = userEvent.setup();
	await user.click(screen.getByRole("button", { name: "Account menu" }));
	await user.click(
		await screen.findByRole("menuitem", {
			name: "Central Philippine University",
		}),
	);
	expect(
		await screen.findByRole("heading", { name: "Organization Management" }),
	).toBeDefined();
	expect(location.pathname).toBe("/organization/settings");
	expect(
		await screen.findByRole("button", { name: "Save organization" }),
	).toBeDefined();
	expect(screen.getByRole("navigation", { name: "Breadcrumb" })).toBeDefined();
	expect(screen.queryByText("Back to dashboard", { exact: false })).toBeNull();
	expect(screen.queryByText("Class Rosters", { exact: false })).toBeNull();
	expect(mocks.api).not.toHaveBeenCalledWith("organization/directory");
	expect(screen.queryByRole("heading", { name: "My Classes" })).toBeNull();
	const description = screen.getByRole("textbox", { name: "Description" });
	await user.clear(description);
	await user.type(description, "Updated training");
	await user.click(screen.getByRole("button", { name: "Save organization" }));
	await waitFor(() =>
		expect(mocks.api).toHaveBeenCalledWith("organization", "PATCH", {
			name: "Central Philippine University",
			description: "Updated training",
		}),
	);
	await user.click(screen.getByRole("link", { name: "User Management" }));
	await screen.findByRole("heading", { name: "User Management" });
	await screen.findByRole("rowheader", { name: /Sample Student/ });
	expect(screen.getByRole("columnheader", { name: "Role" })).toBeDefined();
	expect(screen.queryByRole("button", { name: "Role" })).toBeNull();
	expect(
		screen.getByRole("button", { name: "Actions for Sample Student" }),
	).toBeDefined();
	expect(screen.getByRole("button", { name: "Invite teacher" })).toBeDefined();
	await user.click(screen.getByRole("button", { name: "Invite teacher" }));
	const invitation = within(
		await screen.findByRole("dialog", { name: "Invite Teacher" }),
	);
	await user.type(
		invitation.getByLabelText("Teacher email"),
		"teacher@example.test",
	);
	await user.click(invitation.getByRole("button", { name: "Send invitation" }));
	expect(
		await screen.findByText("Invitation email is unavailable."),
	).toBeDefined();
	expect(invitation.queryByRole("alert")).toBeNull();
	expect(invitation.getByLabelText("Teacher email")).toHaveProperty(
		"value",
		"teacher@example.test",
	);
	await user.click(invitation.getByRole("button", { name: "Cancel" }));

	await user.click(screen.getByRole("link", { name: "Requests" }));
	expect(
		await screen.findByRole("heading", { name: "Teacher Join Requests" }),
	).toBeDefined();
});
