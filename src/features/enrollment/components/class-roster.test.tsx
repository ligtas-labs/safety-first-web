// @vitest-environment jsdom

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { AuthProvider } from "@/contexts/auth-context";
import { Dashboard } from "@/features/dashboard";
import { mocks } from "@/test/auth-client-fixture";
import { ClassRoster } from "./class-roster";

vi.mock(
	"@/lib/auth-client",
	async () => (await import("@/test/auth-client-fixture")).authClientMock,
);

test("a teacher can approve, deny, and revoke from the class roster", async () => {
	const classroom = {
		id: "class-1",
		name: "Site inspection",
		term: "Term 1",
		requests: [
			{ id: "sam", displayName: "Sam" },
			{ id: "lee", displayName: "Lee" },
		],
		roster: [] as { id: string; displayName: string }[],
	};
	mocks.api.mockImplementation(async (path) => {
		if (path === "account")
			return {
				status: "active",
				role: "teacher",
				organization: { name: "School" },
			};
		if (path === "classes") return [{ ...classroom }];
		if (path === "classes/class-1/enrollments/sam/approve") {
			classroom.roster = classroom.requests.filter((row) => row.id === "sam");
			classroom.requests = classroom.requests.filter((row) => row.id !== "sam");
		}
		if (path === "classes/class-1/enrollments/lee/deny")
			classroom.requests = [];
		if (path === "classes/class-1/enrollments/sam/revoke")
			classroom.roster = [];
		if (
			path.endsWith("/approve") ||
			path.endsWith("/deny") ||
			path.endsWith("/revoke")
		)
			return undefined;
		return [];
	});
	history.replaceState(null, "", "/classes/class-1");
	const user = userEvent.setup();
	render(
		<QueryClientProvider client={new QueryClient()}>
			<AuthProvider>
				<Dashboard name="Casey" />
			</AuthProvider>
		</QueryClientProvider>,
	);
	await user.click(await screen.findByRole("button", { name: /^Students$/ }));
	await user.click(screen.getByRole("button", { name: "Requests (2)" }));
	await user.click(
		await screen.findByRole("button", { name: "Actions for Sam" }),
	);
	await user.click(
		await screen.findByRole("menuitem", { name: "Approve enrollment" }),
	);
	await user.click(
		await screen.findByRole("button", { name: "Actions for Lee" }),
	);
	await user.click(
		await screen.findByRole("menuitem", { name: "Deny enrollment" }),
	);
	await user.click(
		within(screen.getByRole("alertdialog")).getByRole("button", {
			name: "Deny enrollment",
		}),
	);
	expect(await screen.findByText("No pending requests.")).toBeDefined();
	await user.click(screen.getByRole("button", { name: "People" }));
	expect(screen.getByRole("columnheader", { name: "Role" })).toBeDefined();
	expect(screen.queryByRole("button", { name: "Role" })).toBeNull();
	await user.click(
		screen.getByRole("checkbox", { name: "Select all people on this page" }),
	);
	expect(screen.getByText(/selected$/)).toBeDefined();
	await user.click(screen.getByRole("button", { name: "Clear Selection" }));
	expect(screen.queryByText(/selected$/)).toBeNull();
	await user.click(
		await screen.findByRole("button", { name: "Actions for Sam" }),
	);
	await user.click(
		await screen.findByRole("menuitem", { name: "Revoke access" }),
	);
	await user.click(
		within(screen.getByRole("alertdialog")).getByRole("button", {
			name: "Cancel",
		}),
	);
	expect(mocks.api).not.toHaveBeenCalledWith(
		"classes/class-1/enrollments/sam/revoke",
		"POST",
		undefined,
	);
	await user.click(
		await screen.findByRole("button", { name: "Actions for Sam" }),
	);
	await user.click(
		await screen.findByRole("menuitem", { name: "Revoke access" }),
	);
	await user.click(
		within(screen.getByRole("alertdialog")).getByRole("button", {
			name: "Revoke access",
		}),
	);
	await waitFor(() =>
		expect(
			screen.queryByRole("button", { name: "Actions for Sam" }),
		).toBeNull(),
	);
	expect(mocks.api).toHaveBeenCalledWith(
		"classes/class-1/enrollments/sam/revoke",
		"POST",
		undefined,
	);
});

test("a regular teacher sees both roster sections without the organization directory", async () => {
	history.replaceState(null, "", "/students");
	mocks.api.mockImplementation(async (path) => {
		if (path === "account")
			return {
				status: "active",
				role: "teacher",
				organization: { isManager: false },
			};
		if (path === "classes")
			return [
				{
					id: "class-1",
					name: "Site inspection",
					term: "Term 1",
					requests: [{ id: "sam", displayName: "Sam" }],
					roster: [{ id: "lee", displayName: "Lee" }],
				},
			];
		throw new Error("Unexpected request");
	});
	render(
		<QueryClientProvider client={new QueryClient()}>
			<AuthProvider>
				<Dashboard name="Casey" />
			</AuthProvider>
		</QueryClientProvider>,
	);
	expect(await screen.findByText("Sam")).toBeDefined();
	expect(
		screen.getByRole("heading", { name: "Approved Students" }),
	).toBeDefined();
	expect(screen.getByText("Lee")).toBeDefined();
	expect(mocks.api).not.toHaveBeenCalledWith("organization/directory");
});

test("bulk enrollment actions appear beside selection and submit one confirmed batch", async () => {
	const user = userEvent.setup();
	const decide = vi.fn(async () => true as const);
	render(
		<ClassRoster
			classroom={{
				id: "class-1",
				name: "Site inspection",
				term: "Term 1",
				requests: [
					{ id: "sam", displayName: "Sam" },
					{ id: "lee", displayName: "Lee" },
				],
			}}
			busy={false}
			decide={decide}
		/>,
	);
	await user.click(screen.getByRole("button", { name: "Requests (2)" }));
	expect(screen.queryByRole("button", { name: "Approve Selected" })).toBeNull();
	await user.click(
		screen.getByRole("checkbox", { name: "Select all people on this page" }),
	);
	const selectionRow = screen.getByText("2 selected").parentElement;
	if (!selectionRow) throw new Error("Expected the selection toolbar");
	await user.click(
		within(selectionRow).getByRole("button", { name: "Approve Selected" }),
	);
	expect(decide).not.toHaveBeenCalled();
	await user.click(
		within(screen.getByRole("alertdialog")).getByRole("button", {
			name: "Approve Selected",
		}),
	);
	expect(decide).toHaveBeenCalledExactlyOnceWith(["lee", "sam"], "approve");
});
