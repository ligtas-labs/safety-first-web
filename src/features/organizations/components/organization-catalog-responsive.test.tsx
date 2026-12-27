// @vitest-environment jsdom

import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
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

test("desktop records expose column sorting and keyboard row actions", async () => {
	viewport(false);
	const onSort = vi.fn();
	const onStatus = vi.fn();
	const school = {
		id: "school",
		name: "Sample school",
		description: "",
		disabledAt: null,
		activeTeachers: 1,
		activeStudents: 2,
		managers: [],
		createdAt: "2026-12-11T00:00:00Z",
	};
	render(
		<PlatformOrganizationsTable
			schools={[school]}
			pending={false}
			sort={{ key: "name", direction: "asc" }}
			onSort={onSort}
			onInvite={vi.fn()}
			onStatus={onStatus}
		/>,
	);
	expect(
		screen
			.getByRole("columnheader", { name: "Organization Name" })
			.getAttribute("aria-sort"),
	).toBe("ascending");
	expect(screen.getByRole("columnheader", { name: "Status" })).toBeDefined();
	expect(screen.queryByRole("button", { name: "Status" })).toBeNull();
	expect(
		screen
			.getByRole("button", { name: "Organization Name" })
			.getAttribute("title"),
	).toBe("Sort Organization Name descending");
	const user = userEvent.setup();
	await user.click(screen.getByRole("button", { name: "Created On" }));
	expect(onSort).toHaveBeenCalledWith("created");
	screen.getByRole("button", { name: "Actions for Sample school" }).focus();
	await user.keyboard("{Enter}");
	await screen.findByRole("menuitem", { name: "Disable Organization" });
	await user.keyboard("{End}{Enter}");
	expect(onStatus).toHaveBeenCalledWith(school);
});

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
						createdAt: "2026-12-11T00:00:00Z",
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
						joinedAt: "2026-12-11T00:00:00Z",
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
			name: "Actions for Sample school",
		}),
	).toBeDefined();
	const members = within(screen.getByRole("list", { name: "School members" }));
	expect(
		members.getByRole("button", { name: "Actions for Sample Learner" }),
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

test.each([false, true])(
	"assigned schools offer moderator handover, mobile=%s",
	async (mobile) => {
		viewport(mobile);
		const onInvite = vi.fn();
		const school = {
			id: "school",
			name: "Sample School",
			description: "",
			disabledAt: null,
			activeTeachers: 1,
			activeStudents: 2,
			managers: [{ id: "moderator", name: "Current Moderator" }],
			createdAt: "2026-12-11T00:00:00Z",
		};
		render(
			<PlatformOrganizationsTable
				schools={[school]}
				pending={false}
				onInvite={onInvite}
				onStatus={vi.fn()}
			/>,
		);
		const user = userEvent.setup();
		screen.getByRole("button", { name: "Actions for Sample School" }).focus();
		await user.keyboard("{Enter}");
		const replacement = await screen.findByRole("menuitem", {
			name: "Replace Organization Moderator",
		});
		expect(
			screen.queryByRole("menuitem", { name: "Invite Organization Moderator" }),
		).toBeNull();
		await user.click(replacement);
		expect(onInvite).toHaveBeenCalledWith(school);
	},
);
