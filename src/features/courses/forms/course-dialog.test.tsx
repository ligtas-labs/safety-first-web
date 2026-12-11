// @vitest-environment jsdom

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { AuthProvider } from "@/contexts/auth-context";
import { Dashboard } from "@/features/dashboard";
import { ApiError } from "@/lib/auth-client";
import { mocks } from "@/test/auth-client-fixture";
import { catalogFixture } from "../test/catalog-fixture";

vi.mock(
	"@/lib/auth-client",
	async () => (await import("@/test/auth-client-fixture")).authClientMock,
);

test("an organization moderator can edit a course and dismiss the save notification", async () => {
	const course = {
		id: "course-1",
		title: "Safety essentials",
		code: "ENGG 1030",
	};
	mocks.api.mockImplementation(async (path, method, body) => {
		if (path === "account")
			return {
				role: "organization_moderator",
				status: "active",
				organization: { name: "School", isManager: true },
			};
		if (path.startsWith("courses?") || path === "courses") return [course];
		if (path.startsWith("courses/catalog?"))
			return catalogFixture(path, [course]);
		if (path === "courses/course-1" && method === "PATCH") {
			const changes = body as { title: string; code: string };
			if (changes.code === "DUPLICATE") throw new ApiError(409);
			Object.assign(course, changes);
			return undefined;
		}
		return [];
	});
	history.replaceState(null, "", "/courses");
	const user = userEvent.setup();
	render(
		<QueryClientProvider client={new QueryClient()}>
			<AuthProvider>
				<Dashboard name="Casey" />
			</AuthProvider>
		</QueryClientProvider>,
	);
	const row = within(
		await screen.findByRole("row", { name: /Safety essentials/ }),
	);
	await user.click(
		row.getByRole("button", { name: "Actions for Safety essentials" }),
	);
	expect(screen.queryByRole("menuitem", { name: "New Class" })).toBeNull();
	await user.click(
		await screen.findByRole("menuitem", { name: "Edit Course" }),
	);
	const dialog = within(screen.getByRole("dialog", { name: "Edit Course" }));
	const title = dialog.getByRole("textbox", { name: "Course title" });
	const code = dialog.getByRole("textbox", { name: /course code/i });
	expect(title).toHaveProperty("value", "Safety essentials");
	await user.clear(title);
	await user.type(title, "Construction safety");
	await user.clear(code);
	await user.type(code, "DUPLICATE");
	await user.click(dialog.getByRole("button", { name: "Save course" }));
	expect((await dialog.findByRole("alert")).textContent).toContain(
		"already uses this code",
	);
	expect(code.getAttribute("aria-invalid")).toBe("true");
	await user.clear(code);
	await user.type(code, "ENGG 1031");
	await user.click(dialog.getByRole("button", { name: "Save course" }));
	await user.click(
		await screen.findByRole("link", { name: "Construction safety" }),
	);
	const actions = within(
		await screen.findByRole("complementary", { name: "Course Actions" }),
	);
	expect(actions.getByRole("button", { name: "Edit course" })).toBeDefined();
	expect((await screen.findByText("Course saved.")).getAttribute("role")).toBe(
		"status",
	);
	await user.click(
		screen.getByRole("button", { name: "Dismiss notification" }),
	);
	expect(screen.queryByText("Course saved.")).toBeNull();
});
