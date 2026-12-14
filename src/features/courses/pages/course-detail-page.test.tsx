// @vitest-environment jsdom

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { AuthProvider } from "@/contexts/auth-context";
import { Dashboard } from "@/features/dashboard";
import { mocks } from "@/test/auth-client-fixture";
import { catalogFixture } from "../test/catalog-fixture";

vi.mock(
	"@/lib/auth-client",
	async () => (await import("@/test/auth-client-fixture")).authClientMock,
);

test.each([true, false])(
	"course publishing requires an organization moderator (%s)",
	async (isManager) => {
		const user = userEvent.setup();
		const course = { id: "course-1", title: "Site safety" };
		let unpublished = false;
		mocks.api.mockImplementation(async (path, method) => {
			if (path === "account")
				return {
					status: "active",
					role: isManager ? "organization_moderator" : "teacher",
					organization: { name: "School", isManager },
				};
			if (path === "courses?includeUnpublished=true")
				return [{ ...course, unpublished }];
			if (path === "courses") return [course];
			if (path === "courses/course-1/unpublish" && method === "POST") {
				unpublished = true;
				return;
			}
			if (path === "courses/course-1/publish" && method === "POST") {
				unpublished = false;
				return;
			}
			if (path.startsWith("courses/catalog?")) {
				const showUnpublished = path.includes("unpublished=true");
				return catalogFixture(
					path,
					showUnpublished === unpublished ? [{ ...course, unpublished }] : [],
				);
			}
			return [];
		});
		history.replaceState(null, "", "/courses/course-1");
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
		const actions = within(
			await screen.findByRole("complementary", { name: "Course Actions" }),
		);
		if (!isManager) {
			expect(
				actions.queryByRole("button", { name: /unpublish course/i }),
			).toBeNull();
			return;
		}
		await user.click(
			actions.getByRole("button", { name: /unpublish course/i }),
		);
		const dialog = within(screen.getByRole("alertdialog"));
		expect(unpublished).toBe(false);
		await user.click(dialog.getByRole("button", { name: "Unpublish course" }));
		await screen.findByText("Course unpublished.");
		expect(location.pathname).toBe("/courses");
		expect(
			(
				await screen.findByRole<HTMLSelectElement>("combobox", {
					name: "Publication Status",
				})
			).value,
		).toBe("unpublished");
		await user.click(await screen.findByRole("link", { name: "Site safety" }));
		expect(
			await screen.findByText("This course is unpublished."),
		).toBeDefined();
		await user.click(
			screen.getByRole("button", { name: "Publish course for Site safety" }),
		);
		await user.click(
			within(screen.getByRole("alertdialog")).getByRole("button", {
				name: "Publish course",
			}),
		);
		await screen.findByText("Course published.");
		expect(
			(
				await screen.findByRole<HTMLSelectElement>("combobox", {
					name: "Publication Status",
				})
			).value,
		).toBe("published");
	},
);
