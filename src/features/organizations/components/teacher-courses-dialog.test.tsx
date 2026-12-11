// @vitest-environment jsdom

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { AuthProvider } from "@/contexts/auth-context";
import { mocks } from "@/test/auth-client-fixture";
import { OrganizationMembersPage } from "../pages/organization-members-page";
import { CourseTeachersDialog } from "./teacher-courses-dialog";

vi.mock(
	"@/lib/auth-client",
	async () => (await import("@/test/auth-client-fixture")).authClientMock,
);

test("a moderator can change a teacher's course assignments from User Management", async () => {
	const members = ["teacher", "student"].map((role) => ({
		id: role,
		displayName: `Sample ${role}`,
		email: `${role}@example.test`,
		role,
		isManager: false,
		disabled: false,
		suspended: false,
		joinedAt: "2026-12-11T00:00:00Z",
	}));
	mocks.api.mockImplementation(async (path) => {
		if (path === "courses") return [{ id: "a", title: "Safety Basics" }];
		if (path.startsWith("organization/members?"))
			return { items: members, offset: 0, limit: 10, total: 2 };
		if (path === "organization/members/teacher/courses") {
			return [
				{ id: "a", title: "Safety Basics", assigned: true, unpublished: false },
				{
					id: "b",
					title: "Hazard Recognition",
					assigned: false,
					unpublished: false,
				},
			];
		}
		return undefined;
	});
	render(
		<QueryClientProvider client={new QueryClient()}>
			<AuthProvider>
				<OrganizationMembersPage />
			</AuthProvider>
		</QueryClientProvider>,
	);
	const user = userEvent.setup();
	await user.click(
		await screen.findByRole("button", { name: "Actions for Sample teacher" }),
	);
	await user.click(
		await screen.findByRole("menuitem", { name: "Assign Courses" }),
	);
	const dialog = within(
		await screen.findByRole("dialog", { name: "Assign Courses" }),
	);
	const previous = await dialog.findByRole("checkbox", {
		name: "Assign Safety Basics",
	});
	expect(previous).toHaveProperty("checked", true);
	await user.click(previous);
	await user.click(
		dialog.getByRole("checkbox", { name: "Assign Hazard Recognition" }),
	);
	await user.click(dialog.getByRole("button", { name: "Save Assignments" }));
	await waitFor(() =>
		expect(mocks.api).toHaveBeenCalledWith(
			"organization/members/teacher/courses",
			"PUT",
			{ courseIds: ["b"] },
		),
	);
});

test("a moderator can save multiple teachers from the course detail picker", async () => {
	mocks.api.mockImplementation(async (path, method) => {
		if (path === "courses/demo/teachers" && method === "GET")
			return [
				{
					id: "one",
					displayName: "Casey",
					email: "one@example.test",
					assigned: true,
				},
				{
					id: "two",
					displayName: "Casey",
					email: "two@example.test",
					assigned: false,
				},
			];
		return undefined;
	});
	render(
		<QueryClientProvider client={new QueryClient()}>
			<AuthProvider>
				<CourseTeachersDialog
					course={{ id: "demo", title: "Site Safety" }}
					onClose={() => {}}
				/>
			</AuthProvider>
		</QueryClientProvider>,
	);
	const user = userEvent.setup();
	const dialog = within(
		await screen.findByRole("dialog", { name: "Assign Teachers" }),
	);
	await user.click(await dialog.findByText("two@example.test"));
	await user.click(dialog.getByRole("button", { name: "Save Assignments" }));
	await waitFor(() =>
		expect(mocks.api).toHaveBeenCalledWith("courses/demo/teachers", "PUT", {
			teacherIds: ["one", "two"],
		}),
	);
});
