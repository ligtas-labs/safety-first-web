// @vitest-environment jsdom

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { AuthProvider } from "@/contexts/auth-context";
import { Dashboard } from "@/features/dashboard";

import { mocks } from "@/test/auth-client-fixture";

vi.mock(
	"@/lib/auth-client",
	async () => (await import("@/test/auth-client-fixture")).authClientMock,
);

test("a manager opens organization settings from the account menu without loading them on the dashboard", async () => {
	mocks.api.mockImplementation(async (path) => {
		if (path === "account")
			return {
				status: "active",
				role: "teacher",
				organization: { name: "School", isManager: true },
			};
		if (path === "organization/directory")
			return {
				organization: { name: "School", description: "Training" },
				classes: [],
				people: [],
			};
		return [];
	});
	render(
		<QueryClientProvider client={new QueryClient()}>
			<AuthProvider>
				<Dashboard name="Sample Teacher" />
			</AuthProvider>
		</QueryClientProvider>,
	);
	await screen.findByRole("heading", { name: "Teacher dashboard" });
	expect(mocks.api).not.toHaveBeenCalledWith("organization/directory");
	const user = userEvent.setup();
	await user.click(screen.getByRole("button", { name: "Account menu" }));
	await user.click(await screen.findByRole("menuitem", { name: "School" }));
	expect(
		await screen.findByRole("heading", { name: "Organization management" }),
	).toBeDefined();
	expect(location.pathname).toBe("/organization/settings");
	expect(screen.queryByRole("heading", { name: "My classes" })).toBeNull();
});
