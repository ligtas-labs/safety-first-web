// @vitest-environment jsdom

import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ListFilters } from "@/components/shared/list-filters";
import { PlatformOrganizationsTable } from "./platform-organizations-table";
import { SchoolMembersTable } from "./school-members-table";

afterEach(() => {
	cleanup();
	vi.unstubAllGlobals();
});

function viewport(mobile: boolean) {
	vi.stubGlobal(
		"matchMedia",
		vi.fn(() => ({
			matches: mobile,
			addEventListener: vi.fn(),
			removeEventListener: vi.fn(),
		})),
	);
}

test("mobile organization and member results are cards with their actions", () => {
	viewport(true);
	render(
		<>
			<PlatformOrganizationsTable
				schools={[
					{
						id: "school",
						name: "Sample school",
						description: "",
						disabledAt: null,
						activeTeachers: 1,
						activeStudents: 2,
						managers: [],
					},
				]}
				pending={false}
				onInvite={vi.fn()}
				onStatus={vi.fn()}
			/>
			<SchoolMembersTable
				members={[
					{
						id: "learner",
						displayName: "Sample Learner",
						email: "learner@example.test",
						role: "student",
						isManager: false,
						suspended: false,
						disabled: false,
					},
				]}
				pending={false}
				onSelect={vi.fn()}
			/>
		</>,
	);
	expect(screen.queryByRole("table")).toBeNull();
	const schools = within(
		screen.getByRole("list", { name: "Organization list" }),
	);
	expect(schools.getByRole("heading", { name: "Sample school" })).toBeDefined();
	expect(
		schools.getByRole("button", {
			name: "Invite Organization Manager for Sample school",
		}),
	).toBeDefined();
	const members = within(screen.getByRole("list", { name: "School members" }));
	expect(
		members.getByRole("button", { name: "Deactivate Sample Learner" }),
	).toBeDefined();
});

test.each([false, true])(
	"filter controls are immediately visible only on desktop, mobile=%s",
	(mobile) => {
		viewport(mobile);
		render(
			<ListFilters
				label="Search organizations"
				filters={{}}
				options={[
					{ name: "status", label: "Status", values: ["active", "disabled"] },
				]}
				onChange={vi.fn()}
			/>,
		);
		if (mobile) {
			expect(screen.getByRole("button", { name: "Filters" })).toBeDefined();
			expect(screen.queryByRole("combobox", { name: "Status" })).toBeNull();
		} else {
			expect(screen.queryByRole("button", { name: "Filters" })).toBeNull();
			expect(screen.getByRole("combobox", { name: "Status" })).toBeDefined();
		}
	},
);
