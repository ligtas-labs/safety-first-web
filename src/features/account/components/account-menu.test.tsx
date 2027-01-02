// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { AccountMenu } from "./account-menu";

afterEach(cleanup);

it.each([true, false])(
	"keeps the complete organization name available (manager %s)",
	async (manager) => {
		const user = userEvent.setup();
		const organizationName = "University".repeat(15);
		render(
			<AccountMenu
				name="Sam"
				active
				busy={false}
				onSignOut={vi.fn()}
				organizationName={organizationName}
				canManageOrganization={manager}
			/>,
		);
		await user.click(screen.getByRole("button", { name: "Account menu" }));
		const label = await screen.findByText(organizationName);
		expect(label.title).toBe(organizationName);
		expect(label.classList.contains("truncate")).toBe(true);
		if (manager)
			expect(
				screen.getByRole("menuitem", { name: organizationName }),
			).toBeTruthy();
		await user.keyboard("{Escape}");
		expect(screen.queryByRole("menu")).toBeNull();
	},
);
