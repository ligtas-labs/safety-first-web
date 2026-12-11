// @vitest-environment jsdom

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { Notifications } from "@/components/shared/notifications";
import { AuthProvider } from "@/contexts/auth-context";
import { Dashboard } from "@/features/dashboard";
import { ApiError } from "@/lib/auth-client";
import { mocks } from "@/test/auth-client-fixture";
import { catalogFixture } from "../test/catalog-fixture";

vi.mock(
	"@/lib/auth-client",
	async () => (await import("@/test/auth-client-fixture")).authClientMock,
);

test("redirects the old archived classes route into My Classes", async () => {
	history.replaceState(null, "", "/archived-classes");
	mocks.api.mockImplementation(async (path) =>
		path === "account"
			? { status: "active", role: "teacher", organization: { name: "School" } }
			: path.startsWith("courses/catalog?")
				? catalogFixture(path, [])
				: [],
	);
	render(
		<QueryClientProvider client={new QueryClient()}>
			<Notifications>
				<AuthProvider>
					<Dashboard name="Casey" />
				</AuthProvider>
			</Notifications>
		</QueryClientProvider>,
	);
	await waitFor(() => expect(location.pathname).toBe("/classes/archived"));
	expect(
		await screen.findByRole("heading", { name: "My Classes" }),
	).toBeDefined();
});

test("a teacher opens My Courses and starts a class from a course card without organization management", async () => {
	mocks.api.mockImplementation(async (path) => {
		if (path === "account")
			return {
				status: "active",
				role: "teacher",
				organization: { name: "School", isManager: false },
			};
		if (
			path === "courses" ||
			path.startsWith("courses?") ||
			path.startsWith("courses/catalog?")
		) {
			const courses = [
				{
					id: "course-1",
					title: "Occupational Safety and Health",
					code: "ENGG 1030",
				},
			];
			return path.startsWith("courses/catalog?")
				? catalogFixture(path, courses)
				: courses;
		}
		if (path === "classes")
			return [
				{
					id: "class-1",
					courseId: "course-1",
					name: "Occupational Safety and Health",
					term: "Term 1",
					stubCode: "749",
				},
			];
		throw new Error("Unexpected request");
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
	const user = userEvent.setup();
	await user.click(await screen.findByRole("button", { name: "My Courses" }));
	expect(
		screen.getByRole("complementary", { name: "My Courses" }),
	).toBeDefined();
	await user.click(screen.getByRole("button", { name: "View all courses" }));
	expect(location.pathname).toBe("/courses");
	expect(screen.queryByRole("link", { name: "Organization" })).toBeNull();
	await user.click(
		await screen.findByRole("link", {
			name: "Occupational Safety and Health",
		}),
	);
	expect(location.pathname).toBe("/courses/course-1");
	const courseTrail = within(
		screen.getByRole("navigation", { name: "Breadcrumb" }),
	);
	expect(
		courseTrail.getByRole("link", { name: "Overview" }).getAttribute("href"),
	).toBe("/dashboard");
	expect(
		courseTrail.getByRole("link", { name: "My Courses" }).getAttribute("href"),
	).toBe("/courses");
	expect(
		await screen.findByRole("heading", { name: "Class Offerings" }),
	).toBeDefined();
	const classCard = within(await screen.findByRole("article"));
	expect(classCard.getByText("Stub code")).toBeDefined();
	expect(classCard.getByText("749")).toBeDefined();
	expect(
		screen.getByRole("link", { name: "Go to class" }).getAttribute("href"),
	).toBe("/classes/class-1");
	await user.click(
		screen.getByRole("button", { name: "Create class for this course" }),
	);
	const form = within(screen.getByRole("dialog", { name: "Create Class" }));
	expect(form.getByText("Occupational Safety and Health")).toBeDefined();
	expect(form.queryByLabelText("Course title")).toBeNull();
});

test("the course catalog pages by offset and resets when the page size changes", async () => {
	const courses = Array.from({ length: 23 }, (_, i) => ({
		id: `course-${i + 1}`,
		title: `Catalog course ${i + 1}`,
	}));
	mocks.api.mockImplementation(async (path) => {
		if (path === "account")
			return {
				role: "teacher",
				status: "active",
				organization: { name: "School" },
			};
		if (path.startsWith("courses/catalog?")) {
			const params = new URLSearchParams(path.split("?")[1]);
			const search = params.get("search");
			const results = search
				? courses.filter((course) => course.title.includes(search))
				: courses;
			return catalogFixture(path, results);
		}
		throw new Error("Unexpected request");
	});
	history.replaceState(null, "", "/courses");
	const user = userEvent.setup();
	render(
		<QueryClientProvider client={new QueryClient()}>
			<Notifications>
				<AuthProvider>
					<Dashboard name="Casey" />
				</AuthProvider>
			</Notifications>
		</QueryClientProvider>,
	);
	const pager = within(
		await screen.findByRole("navigation", { name: "Course pagination" }),
	);
	expect(pager.getByRole("button", { name: "Previous page" })).toHaveProperty(
		"disabled",
		true,
	);
	expect(pager.getByRole("status").textContent).toBe("1–10 of 23");
	expect(screen.queryByRole("link", { name: "Catalog course 11" })).toBeNull();
	await user.click(pager.getByRole("button", { name: "Next page" }));
	expect(
		await screen.findByRole("link", { name: "Catalog course 11" }),
	).toBeDefined();
	expect(mocks.api).toHaveBeenCalledWith("courses/catalog?offset=10&limit=10");
	await user.click(pager.getByRole("button", { name: "Next page" }));
	expect(
		await screen.findByRole("link", { name: "Catalog course 23" }),
	).toBeDefined();
	expect(pager.getByRole("button", { name: "Next page" })).toHaveProperty(
		"disabled",
		true,
	);
	await user.click(pager.getByRole("button", { name: "Previous page" }));
	expect(
		await screen.findByRole("link", { name: "Catalog course 11" }),
	).toBeDefined();
	await user.selectOptions(pager.getByLabelText("Rows per page"), "25");
	expect(
		await screen.findByRole("link", { name: "Catalog course 23" }),
	).toBeDefined();
	expect(mocks.api).toHaveBeenCalledWith("courses/catalog?offset=0&limit=25");
	expect(pager.getByRole("status").textContent).toBe("1–23 of 23");
	expect(pager.getByRole("button", { name: "Previous page" })).toHaveProperty(
		"disabled",
		true,
	);
	const searchbox = screen.getByRole("searchbox", {
		name: "Search by course name or code",
	});
	await user.type(searchbox, "23");
	await user.click(screen.getByRole("button", { name: "Search" }));
	await waitFor(() =>
		expect(pager.getByRole("status").textContent).toBe("1–1 of 1"),
	);
	await user.selectOptions(
		screen.getByLabelText("Class activity"),
		"without-classes",
	);
	await user.click(screen.getByRole("button", { name: "Course" }));
	await waitFor(() =>
		expect(mocks.api).toHaveBeenCalledWith(
			"courses/catalog?offset=0&limit=25&search=23&activity=without-classes&sort=title&direction=desc",
		),
	);
	await user.click(screen.getByRole("button", { name: "Clear filters" }));
	await waitFor(() =>
		expect(pager.getByRole("status").textContent).toBe("1–23 of 23"),
	);
	expect(mocks.api).not.toHaveBeenCalledWith("courses");
});

test("course catalog shows a skeleton during loading and recovers from a failed request", async () => {
	let rejectFirst: (reason: Error) => void = () => {};
	const first = new Promise<never>((_resolve, reject) => {
		rejectFirst = reject;
	});
	let attempts = 0;
	mocks.api.mockImplementation(async (path) => {
		if (path === "account")
			return {
				role: "teacher",
				status: "active",
				organization: { name: "School" },
			};
		if (path.startsWith("courses/catalog?")) {
			if (++attempts === 1) return first;
			return catalogFixture(path, [
				{ id: "course-1", title: "Recovered course" },
			]);
		}
		return [];
	});
	history.replaceState(null, "", "/courses");
	const user = userEvent.setup();
	const cache = new QueryClient({
		defaultOptions: { queries: { retry: false } },
	});
	render(
		<QueryClientProvider client={cache}>
			<Notifications>
				<AuthProvider>
					<Dashboard name="Casey" />
				</AuthProvider>
			</Notifications>
		</QueryClientProvider>,
	);
	expect(await screen.findByText("Loading courses...")).toBeDefined();
	expect(screen.queryByRole("table", { name: "All courses" })).toBeNull();
	rejectFirst(new ApiError(500));
	expect(await screen.findByText("Courses could not be loaded.")).toBeDefined();
	await user.click(screen.getByRole("button", { name: "Retry" }));
	expect(
		await screen.findByRole("link", { name: "Recovered course" }),
	).toBeDefined();
	expect(screen.queryByRole("button", { name: "Retry" })).toBeNull();
});

test("a manager can unpublish from the course row menu after confirming", async () => {
	const user = userEvent.setup();
	const course = { id: "course-1", title: "Site safety" };
	let unpublished = false;
	mocks.api.mockImplementation(async (path, method) => {
		if (path === "account")
			return {
				status: "active",
				role: "organization_moderator",
				organization: { name: "School", isManager: true },
			};
		if (path === "courses/course-1/unpublish" && method === "POST") {
			unpublished = true;
			return;
		}
		if (path.startsWith("courses/catalog?"))
			return catalogFixture(path, unpublished ? [] : [course]);
		return [];
	});
	history.replaceState(null, "", "/courses");
	const cache = new QueryClient({
		defaultOptions: { queries: { retry: false } },
	});
	render(
		<QueryClientProvider client={cache}>
			<Notifications>
				<AuthProvider>
					<Dashboard name="Casey" />
				</AuthProvider>
			</Notifications>
		</QueryClientProvider>,
	);

	const action = await screen.findByRole("button", {
		name: "Actions for Site safety",
	});
	await user.click(action);
	await user.click(
		await screen.findByRole("menuitem", { name: "Unpublish course" }),
	);
	await user.click(
		within(screen.getByRole("alertdialog")).getByRole("button", {
			name: "Cancel",
		}),
	);
	expect(unpublished).toBe(false);
	await user.click(action);
	await user.click(
		await screen.findByRole("menuitem", { name: "Unpublish course" }),
	);
	await user.click(
		within(screen.getByRole("alertdialog")).getByRole("button", {
			name: "Unpublish course",
		}),
	);
	await screen.findByText("Course unpublished.");
	await screen.findByText("No published courses yet.");
	expect(screen.queryByRole("link", { name: "Site safety" })).toBeNull();
	expect(location.pathname).toBe("/courses");
	expect(
		mocks.api.mock.calls.filter(([path]) => path === "account"),
	).toHaveLength(1);
});

test("mobile catalog groups course filters behind one button", async () => {
	vi.stubGlobal(
		"matchMedia",
		vi.fn(() => ({
			matches: true,
			addEventListener: vi.fn(),
			removeEventListener: vi.fn(),
		})),
	);
	try {
		history.replaceState(null, "", "/courses");
		mocks.api.mockImplementation(async (path) => {
			if (path === "account")
				return {
					status: "active",
					role: "organization_moderator",
					organization: { name: "School", isManager: true },
				};
			if (path.startsWith("courses/catalog?"))
				return catalogFixture(path, [{ id: "course-1", title: "Site safety" }]);
			throw new Error("Unexpected request");
		});
		render(
			<QueryClientProvider client={new QueryClient()}>
				<Notifications>
					<AuthProvider>
						<Dashboard name="Casey" />
					</AuthProvider>
				</Notifications>
			</QueryClientProvider>,
		);
		const user = userEvent.setup();
		const cards = within(await screen.findByRole("list", { name: "Courses" }));
		const actions = cards.getByRole("button", {
			name: "Actions for Site safety",
		});
		await user.click(actions);
		expect(screen.queryByRole("menuitem", { name: "New Class" })).toBeNull();
		expect(
			await screen.findByRole("menuitem", { name: "Edit Course" }),
		).toBeDefined();
		expect(
			screen.getByRole("menuitem", { name: "Unpublish course" }),
		).toBeDefined();
		await user.keyboard("{Escape}");

		const filters = await screen.findByRole("button", { name: "Filters" });
		expect(filters.getAttribute("aria-expanded")).toBe("false");
		expect(
			screen.queryByRole("combobox", { name: "Class activity" }),
		).toBeNull();
		expect(
			screen.getByRole("searchbox", { name: "Search by course name or code" }),
		).toBeDefined();

		await user.click(filters);
		expect(filters.getAttribute("aria-expanded")).toBe("true");
		expect(
			screen.getByRole("combobox", { name: "Class activity" }),
		).toBeDefined();
		expect(
			screen.getByRole("combobox", { name: "Publication status" }),
		).toBeDefined();
		await user.selectOptions(
			screen.getByRole("combobox", { name: "Sort by" }),
			"classes:desc",
		);
		await waitFor(() => {
			expect(mocks.api).toHaveBeenCalledWith(
				expect.stringContaining("sort=classes&direction=desc"),
			);
		});

		await user.click(filters);
		expect(filters.getAttribute("aria-expanded")).toBe("false");
		expect(screen.queryByRole("combobox", { name: "Sort by" })).toBeNull();
	} finally {
		vi.unstubAllGlobals();
	}
});
