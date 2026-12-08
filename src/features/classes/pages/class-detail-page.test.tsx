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
import { Dashboard } from "@/features/dashboard";

import { ApiError } from "@/lib/auth-client";
import { mocks } from "@/test/auth-client-fixture";

vi.mock(
	"@/lib/auth-client",
	async () => (await import("@/test/auth-client-fixture")).authClientMock,
);

test("a teacher can see a class code again in a dashboard with an empty cache", async () => {
	const classroom = { id: "class-1", name: "Site inspection", term: "Term 1" };
	let joinCode: string | null = null;
	mocks.api.mockImplementation(async (path) => {
		if (path === "account")
			return {
				id: "teacher-1",
				status: "active",
				role: "teacher",
				organization: { name: "School" },
			};
		if (path === "classes") return [{ ...classroom, joinCode }];
		if (path === "classes/class-1/join-code") {
			joinCode = "DEMO3401";
			return { id: classroom.id, joinCode };
		}
		throw new Error("Unexpected request");
	});
	const view = () => (
		<QueryClientProvider client={new QueryClient()}>
			<AuthProvider>
				<Dashboard name="Casey" />
			</AuthProvider>
		</QueryClientProvider>
	);
	history.replaceState(null, "", "/classes/class-1");
	const first = render(view());
	const user = userEvent.setup();
	await user.click(
		await screen.findByRole("button", { name: "Set up class code" }),
	);
	expect(await screen.findByText("DEMO3401")).toBeDefined();
	first.unmount();
	render(view());
	expect(await screen.findByText("DEMO3401")).toBeDefined();
	expect(
		screen.queryByRole("button", { name: "Set up class code" }),
	).toBeNull();
});

test("a teacher can edit, archive and republish a class opened directly", async () => {
	const classroom = {
		id: "class-1",
		courseId: "course-1",
		name: "Site inspection",
		term: "Term 1",
		stubCode: "123",
		startsOn: "2026-11-01",
		endsOn: "2026-11-30",
	};
	let archived = false;
	mocks.api.mockImplementation(async (path, method, body) => {
		if (path === "account")
			return {
				id: "teacher-1",
				status: "active",
				role: "teacher",
				organization: { name: "School" },
			};
		if (path === "classes") return archived ? [] : [classroom];
		if (path === "classes?archived=true") return archived ? [classroom] : [];
		if (path === "classes/class-1" && method === "PATCH") {
			if (body.stubCode === "duplicate") throw new ApiError(409);
			return undefined;
		}
		if (path === "classes/class-1/archive" && method === "POST") {
			archived = true;
			return undefined;
		}
		if (path === "classes/class-1/republish" && method === "POST") {
			archived = false;
			return undefined;
		}
		throw new Error("Unexpected request");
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
	const settings = await screen.findByRole("complementary", {
		name: "Class settings",
	});
	const edit = within(settings);
	expect(edit.queryByRole("textbox", { name: "Class name" })).toBeNull();
	expect(screen.getByRole("region", { name: "Class access" })).toBeDefined();
	const stubCode = edit.getByRole("textbox", { name: /stub code/i });
	expect(stubCode).toHaveProperty("value", "123");
	expect(edit.getByLabelText("Start date")).toHaveProperty(
		"value",
		"2026-11-01",
	);
	expect(edit.getByLabelText("End date")).toHaveProperty("value", "2026-11-30");
	await user.clear(stubCode);
	await user.type(stubCode, "duplicate");
	await user.click(edit.getByRole("button", { name: "Save class details" }));
	expect(
		await edit.findByText(
			"This course already has a class with that stub code.",
		),
	).toBeDefined();
	expect(stubCode).toHaveProperty("value", "duplicate");
	await user.clear(stubCode);
	await user.type(stubCode, "749");
	fireEvent.change(edit.getByLabelText("Start date"), {
		target: { value: "2026-12-01" },
	});
	fireEvent.change(edit.getByLabelText("End date"), {
		target: { value: "2026-12-30" },
	});
	await user.click(screen.getByRole("button", { name: "Save class details" }));
	expect(
		await screen.findByRole("heading", { name: "Site inspection" }),
	).toBeDefined();
	expect(mocks.api).toHaveBeenCalledWith("classes/class-1", "PATCH", {
		stubCode: "749",
		startsOn: "2026-12-01",
		endsOn: "2026-12-30",
	});
	await user.click(screen.getByRole("button", { name: "Archive class" }));
	await user.click(screen.getByRole("button", { name: "Cancel" }));
	expect(archived).toBe(false);
	await user.click(screen.getByRole("button", { name: "Archive class" }));
	await user.click(
		within(screen.getByRole("alertdialog")).getByRole("button", {
			name: "Archive class",
		}),
	);
	expect(await screen.findByText("Archived · Read-only")).toBeDefined();
	expect(
		screen.queryByRole("button", { name: "Save class details" }),
	).toBeNull();
	expect(
		screen.queryByRole("button", { name: "Set up class code" }),
	).toBeNull();
	await user.click(
		within(screen.getByRole("navigation", { name: "Breadcrumb" })).getByRole(
			"link",
			{ name: "Archived classes" },
		),
	);
	expect(location.pathname).toBe("/archived-classes");
	await user.click(
		await screen.findByRole("link", { name: "View class details" }),
	);
	const republish = await screen.findByRole("button", {
		name: "Republish class",
	});
	fireEvent.change(
		within(republish.closest("form") as HTMLFormElement).getByLabelText(
			"End date",
		),
		{
			target: { value: "2099-12-30" },
		},
	);
	await user.click(screen.getByRole("button", { name: "Republish class" }));
	await waitFor(() =>
		expect(
			screen.getByRole("button", { name: "Save class details" }),
		).toBeDefined(),
	);
	expect(mocks.api).toHaveBeenCalledWith("classes/class-1/republish", "POST", {
		endsOn: "2099-12-30",
	});
});

test("students can open archived class details without teacher actions", async () => {
	mocks.api.mockImplementation(async (path) => {
		if (path === "account")
			return {
				status: "active",
				role: "student",
				organization: { name: "School" },
			};
		if (path === "classes?archived=true")
			return [
				{
					id: "class-1",
					name: "Site inspection",
					term: "Term 1",
					status: "approved",
					teacherName: "Casey",
				},
			];
		return [];
	});
	const user = userEvent.setup();
	render(
		<QueryClientProvider client={new QueryClient()}>
			<AuthProvider>
				<Dashboard name="Sample Student" />
			</AuthProvider>
		</QueryClientProvider>,
	);
	await user.click(await screen.findByRole("button", { name: "My Classes" }));
	await user.click(
		await screen.findByRole("link", { name: /Site inspection.*Read-only/ }),
	);
	expect(await screen.findByText("Archived · Read-only")).toBeDefined();
	expect(screen.queryByRole("button", { name: "Republish class" })).toBeNull();
	expect(screen.queryByRole("link", { name: "Archived classes" })).toBeNull();
	expect(
		screen.queryByRole("button", { name: "Approve enrollment" }),
	).toBeNull();
});

test.each(["revoked", "pending", "denied"])(
	"a %s request cannot open the class detail URL",
	async (status) => {
		history.replaceState(null, "", "/classes/revoked");
		mocks.api.mockImplementation(async (path) => {
			if (path === "account")
				return {
					status: "active",
					role: "student",
					organization: { name: "School" },
				};
			if (path === "classes")
				return [
					{
						id: "revoked",
						name: "Requested class",
						term: "Term 1",
						status,
					},
					{
						id: "approved",
						name: "Other class",
						term: "Term 1",
						status: "approved",
					},
				];
			return [];
		});

		render(
			<QueryClientProvider client={new QueryClient()}>
				<AuthProvider>
					<Dashboard name="Sample Student" />
				</AuthProvider>
			</QueryClientProvider>,
		);
		expect(await screen.findByText("This class is unavailable.")).toBeDefined();
		const breadcrumb = screen.getByRole("navigation", { name: "Breadcrumb" });
		await userEvent
			.setup()
			.click(within(breadcrumb).getByRole("link", { name: "My Classes" }));
		expect(
			await screen.findByRole("link", { name: "Other class" }),
		).toBeDefined();
		expect(screen.queryByRole("link", { name: /Requested class/ })).toBeNull();
		if (status !== "revoked") {
			expect(
				(
					await screen.findAllByText(
						status === "pending" ? "Pending approval" : "Denied",
					)
				).length,
			).toBeGreaterThan(0);
		}
	},
);
