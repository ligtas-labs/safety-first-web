// @vitest-environment jsdom

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
	fireEvent,
	render,
	screen,
	waitFor,
	within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { AuthProvider } from "@/contexts/auth-context";
import { catalogFixture } from "@/features/courses/test/catalog-fixture";
import { Dashboard } from "@/features/dashboard";
import { ApiError } from "@/lib/auth-client";
import { mocks } from "@/test/auth-client-fixture";

import { useClassDialog } from "../hooks/use-class-dialog";
import { ClassDialog } from "./class-dialog";

vi.mock(
	"@/lib/auth-client",
	async () => (await import("@/test/auth-client-fixture")).authClientMock,
);

test("class creation sends the date range and the legacy term label", async () => {
	const createdCourse = {
		id: "course-1",
		title: "December class",
		code: "ENGG 1030",
	};
	let courses: (typeof createdCourse)[] = [];
	mocks.api.mockImplementation(async (path, method) => {
		if (path === "account")
			return {
				status: "active",
				role: "teacher",
				organization: { name: "School" },
			};
		if (path === "courses" && method === "POST") {
			courses = [createdCourse];
			return createdCourse;
		}
		if (path.startsWith("courses?") || path === "courses") return courses;
		if (path.startsWith("courses/catalog?"))
			return catalogFixture(path, courses);
		if (path === "classes" && method === "POST")
			return { id: "class-1", joinCode: "DEMO3401" };
		return [];
	});
	render(
		<QueryClientProvider client={new QueryClient()}>
			<AuthProvider>
				<Dashboard name="Sample Teacher" />
			</AuthProvider>
		</QueryClientProvider>,
	);
	const user = userEvent.setup();
	await user.click(await screen.findByRole("button", { name: "My Courses" }));
	expect(
		screen.getByRole("complementary", { name: "My Courses" }),
	).toBeDefined();

	const coursesSheet = within(
		screen.getByRole("complementary", { name: "My Courses" }),
	);
	expect(
		coursesSheet.queryByRole("heading", { name: "Archived classes" }),
	).toBeNull();
	expect(screen.getByRole("link", { name: "Archived classes" })).toBeDefined();
	await user.click(coursesSheet.getByRole("button", { name: "Add course" }));
	const courseForm = within(
		screen.getByRole("dialog", { name: "Create course" }),
	);
	const code = courseForm.getByLabelText("Course code (optional)");
	expect(courseForm.getByText("0/40")).toBeDefined();
	await user.type(code, "A".repeat(41));
	expect((code as HTMLInputElement).value).toHaveLength(40);
	expect(courseForm.getByText("40/40 · Limit reached")).toBeDefined();
	await user.clear(code);
	expect(courseForm.getByText("0/40")).toBeDefined();
	await user.type(courseForm.getByLabelText("Course title"), "December class");
	await user.click(courseForm.getByRole("button", { name: "Create course" }));
	expect(location.pathname).toBe("/");
	await screen.findByRole("link", { name: "December class ENGG 1030" });
	await user.click(screen.getByRole("button", { name: "View all courses" }));
	await user.click(await screen.findByRole("link", { name: "December class" }));
	await user.click(
		await screen.findByRole("button", { name: "Create class for this course" }),
	);
	fireEvent.change(screen.getByLabelText("Start date"), {
		target: { value: "2026-12-01" },
	});
	fireEvent.change(screen.getByLabelText("End date"), {
		target: { value: "2026-11-30" },
	});
	const dialog = within(screen.getByRole("dialog", { name: "Create class" }));
	await user.click(dialog.getByRole("button", { name: "Create class" }));
	expect(dialog.getByLabelText("End date").getAttribute("aria-invalid")).toBe(
		"true",
	);
	expect(dialog.getByRole("alert").textContent).toContain(
		"End date must be on or after the start date.",
	);
	expect(
		mocks.api.mock.calls.some(
			([path, method]) => path === "classes" && method === "POST",
		),
	).toBe(false);
	fireEvent.change(screen.getByLabelText("End date"), {
		target: { value: "2026-12-30" },
	});
	await user.click(
		within(screen.getByRole("dialog", { name: "Create class" })).getByRole(
			"button",
			{ name: "Create class" },
		),
	);
	await waitFor(() =>
		expect(mocks.api).toHaveBeenCalledWith("classes", "POST", {
			name: "December class",
			courseId: "course-1",
			stubCode: "",
			startsOn: "2026-12-01",
			endsOn: "2026-12-30",
			term: "2026-12-01 to 2026-12-30",
		}),
	);
	await waitFor(() =>
		expect(screen.queryByRole("dialog", { name: "Create class" })).toBeNull(),
	);
	expect(screen.getByRole("status").textContent).toContain("DEMO3401");
});

test("shows class code validation beside the input and preserves a rejected code", async () => {
	mocks.api.mockImplementation(async (path) => {
		if (path === "account")
			return {
				status: "active",
				role: "student",
				organization: { name: "School" },
			};
		if (path === "classes/join") throw new ApiError(400);
		return [];
	});
	const user = userEvent.setup();
	render(
		<QueryClientProvider client={new QueryClient()}>
			<AuthProvider>
				<Dashboard name="Casey" />
			</AuthProvider>
		</QueryClientProvider>,
	);
	await user.click(await screen.findByRole("button", { name: "My Classes" }));
	await user.click(
		await screen.findByRole("button", { name: "Enter class code" }),
	);
	const form = within(
		screen.getByRole("dialog", { name: "Request class access" }),
	);
	const code = form.getByRole("textbox", { name: "Class code" });
	await user.type(code, "bad code");
	await user.click(form.getByRole("button", { name: "Request access" }));
	expect(form.getByRole("alert").textContent).toContain("Use only letters");
	expect(code.getAttribute("aria-invalid")).toBe("true");
	expect(mocks.api).not.toHaveBeenCalledWith(
		"classes/join",
		"POST",
		expect.anything(),
	);
	await user.clear(code);
	await user.type(code, "CPU-2026-ABCDEFGH");
	await user.click(form.getByRole("button", { name: "Request access" }));
	expect((await form.findByRole("alert")).textContent).toContain(
		"Enter a valid join code",
	);
	expect(code).toHaveProperty("value", "CPU-2026-ABCDEFGH");
	expect(code.getAttribute("aria-invalid")).toBe("true");
});

function CourseActions({ save }: { save: () => Promise<undefined> }) {
	const { openClassForm, dialogProps } = useClassDialog(() => {});
	return (
		<>
			<button
				type="button"
				onClick={() => openClassForm({ id: "a", title: "Course A" })}
			>
				Create for A
			</button>
			<button
				type="button"
				onClick={() => openClassForm({ id: "b", title: "Course B" })}
			>
				Create for B
			</button>
			<ClassDialog {...dialogProps} teacher change={save} busy={false} />
		</>
	);
}

test("a fresh class draft clears values and inline errors from the previous course", async () => {
	const save = vi.fn(async () => undefined);

	render(<CourseActions save={save} />);
	fireEvent.click(screen.getByRole("button", { name: "Create for A" }));
	const dialog = within(screen.getByRole("dialog", { name: "Create class" }));
	const stub = dialog.getByLabelText("Section / stub code (optional)");
	const start = dialog.getByLabelText("Start date");
	const end = dialog.getByLabelText("End date");
	fireEvent.change(stub, { target: { value: "749" } });
	fireEvent.change(start, { target: { value: "2027-01-01" } });
	fireEvent.change(end, { target: { value: "2027-01-30" } });
	fireEvent.click(dialog.getByRole("button", { name: "Create class" }));
	await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
	expect(stub).toHaveProperty("value", "749");
	expect(start).toHaveProperty("value", "2027-01-01");
	expect(end).toHaveProperty("value", "2027-01-30");
	fireEvent.change(end, { target: { value: "2026-12-31" } });
	fireEvent.click(dialog.getByRole("button", { name: "Create class" }));
	expect(end.getAttribute("aria-invalid")).toBe("true");
	fireEvent.click(dialog.getByRole("button", { name: "Cancel" }));
	fireEvent.click(screen.getByRole("button", { name: "Create for B" }));
	expect(dialog.getByText("Course B")).toBeDefined();
	for (const field of [stub, start, end]) {
		expect(field).toHaveProperty("value", "");
		expect(field.hasAttribute("aria-invalid")).toBe(false);
	}
	expect(dialog.queryByRole("alert")).toBeNull();
});
