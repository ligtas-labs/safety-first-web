// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
	cleanup,
	fireEvent,
	render,
	screen,
	waitFor,
	within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, expect, test, vi } from "vitest";
import { SignIn } from "@/features/auth";
import { Dashboard } from "@/features/dashboard";

import { ApiError } from "@/lib/auth-client";

const mocks = vi.hoisted(() => ({
	api: vi.fn(),
	signup: vi.fn(),
	verify: vi.fn(),
	signin: vi.fn(),
	recover: vi.fn(),
	reset: vi.fn(),
	logout: vi.fn(),
}));
vi.mock("@/lib/auth-client", () => ({
	api: mocks.api,
	ApiError: class extends Error {
		readonly status: number;
		constructor(status: number) {
			super("Access denied");
			this.status = status;
		}
	},
	auth: {
		signUp: { email: mocks.signup },
		signIn: { email: mocks.signin },
		$fetch: mocks.verify,
		requestPasswordReset: mocks.recover,
		resetPassword: mocks.reset,
		signOut: mocks.logout,
	},
}));
beforeAll(() => {
	if (!HTMLDialogElement.prototype.showModal) {
		Object.defineProperties(HTMLDialogElement.prototype, {
			showModal: {
				value(this: HTMLDialogElement) {
					this.open = true;
				},
			},
			close: {
				value(this: HTMLDialogElement) {
					this.open = false;
				},
			},
		});
	}
	if (!document.elementFromPoint)
		Object.defineProperty(document, "elementFromPoint", { value: () => null });
	if (!Element.prototype.getAnimations)
		Object.defineProperty(Element.prototype, "getAnimations", {
			configurable: true,
			value: () => [],
		});
});
afterEach(() => {
	cleanup();
	vi.restoreAllMocks();
	vi.resetAllMocks();
	history.replaceState(null, "", "/");
});
test("signup moves to verification and submits the emailed code for that address", async () => {
	const user = userEvent.setup();
	mocks.signup.mockResolvedValue({ error: null });
	mocks.verify.mockResolvedValue({ error: null });
	const onVerified = vi.fn();
	history.replaceState(null, "", "/mobile/login?state=fixture");
	render(
		<SignIn
			initialMode="signup"
			oauthQuery="state=fixture"
			onVerified={onVerified}
		/>,
	);
	await user.type(screen.getByLabelText("Email"), "sam@example.test");
	await user.type(screen.getByLabelText("Password"), "synthetic123");
	const confirmation = screen.getByLabelText("Confirm password", {
		exact: true,
	});
	await user.type(confirmation, "different123");
	const continueButton = screen.getByRole("button", { name: "Continue" });
	await user.click(continueButton);
	expect(await screen.findByText("Passwords do not match.")).toBeDefined();
	expect(confirmation).toHaveProperty("value", "different123");
	await user.clear(confirmation);
	await user.type(confirmation, "synthetic123");
	await user.click(continueButton);
	expect(document.activeElement).toBe(
		screen.getByRole("heading", { name: "Set up your profile" }),
	);
	expect(
		screen
			.getByText("Profile details")
			.closest("li")
			?.getAttribute("aria-current"),
	).toBe("step");
	await user.type(screen.getByLabelText("Display name"), "Sam");
	await user.click(
		screen.getByRole("button", { name: "Send verification code" }),
	);
	const codeInput = await screen.findByLabelText("Verification code");
	expect(mocks.signup).toHaveBeenCalledWith(
		expect.objectContaining({
			email: "sam@example.test",
			password: "synthetic123",
			name: "Sam",
		}),
	);
	expect(document.activeElement).toBe(
		screen.getByRole("heading", { name: "Verify email" }),
	);
	expect(
		screen
			.getByText("Verify email", { selector: "li span" })
			.closest("li")
			?.getAttribute("aria-current"),
	).toBe("step");
	const resend = screen.getByRole("button", {
		name: "Resend verification code",
	});
	expect(resend).toHaveProperty("disabled", true);
	expect(screen.getByText(/Request another code in \d+s/)).toBeDefined();
	const time = vi.spyOn(Date, "now").mockReturnValue(Date.now() + 61_000);
	await waitFor(() => expect(resend).toHaveProperty("disabled", false), {
		timeout: 2000,
	});
	await user.click(resend);
	expect(mocks.verify).toHaveBeenCalledWith(
		"/email-otp/send-verification-otp",
		{
			method: "POST",
			body: { email: "sam@example.test", type: "email-verification" },
		},
	);
	expect(await screen.findByText(/New code requested/)).toBeDefined();
	expect(resend).toHaveProperty("disabled", true);
	time.mockRestore();
	await user.click(codeInput);
	await user.type(codeInput, "01x2");
	expect(codeInput).toHaveProperty("value", "012");
	await user.paste("345");
	await user.click(screen.getByRole("button", { name: "Verify email" }));
	await waitFor(() => expect(onVerified).toHaveBeenCalledOnce());
	expect(mocks.verify).toHaveBeenCalledWith("/email-otp/verify-email", {
		method: "POST",
		body: { email: "sam@example.test", otp: "012345" },
	});
});
test("a failed sign-in displays the provider error", async () => {
	const user = userEvent.setup();
	mocks.signin.mockResolvedValue({
		error: { status: 401, message: "Invalid credentials" },
	});
	render(<SignIn />);
	await user.type(screen.getByLabelText("Email"), "sam@example.test");
	await user.type(screen.getByLabelText("Password"), "wrong");
	await user.click(screen.getByRole("button", { name: "Sign in" }));
	expect(await screen.findByText("Invalid email or password.")).toBeDefined();
});
test("invalid sign-in inputs show their reason and clear as they are corrected", async () => {
	const user = userEvent.setup();
	mocks.signin.mockResolvedValue({ error: null });
	render(<SignIn />);
	const email = screen.getByLabelText("Email");
	const password = screen.getByLabelText("Password");
	await user.type(email, "invalid");
	await user.click(screen.getByRole("button", { name: "Sign in" }));
	expect(email.getAttribute("aria-invalid")).toBe("true");
	expect(password.getAttribute("aria-invalid")).toBe("true");
	expect(screen.getByText("Enter a valid email address.")).toBeDefined();
	expect(screen.getByText("Enter your password.")).toBeDefined();
	expect(mocks.signin).not.toHaveBeenCalled();
	await user.clear(email);
	await user.type(email, "sam@example.test");
	await user.type(password, "synthetic123");
	expect(email.getAttribute("aria-invalid")).toBeNull();
	expect(password.getAttribute("aria-invalid")).toBeNull();
	await user.click(screen.getByRole("button", { name: "Sign in" }));
	await waitFor(() => expect(mocks.signin).toHaveBeenCalledOnce());
});
test("signing out clears private query data and returns to the sign-in route", async () => {
	mocks.api.mockImplementation(async (path) =>
		path === "account"
			? { status: "active", role: "student", displayName: "Sample Student" }
			: [],
	);
	mocks.logout.mockResolvedValue({ error: null });
	const cache = new QueryClient();
	render(
		<QueryClientProvider client={cache}>
			<Dashboard name="Sample Student" />
		</QueryClientProvider>,
	);
	await screen.findByRole("heading", { name: "Student dashboard" });
	expect(cache.getQueryData(["account"])).toBeDefined();
	const user = userEvent.setup();
	await user.click(screen.getByRole("button", { name: "Account menu" }));
	await user.click(await screen.findByRole("menuitem", { name: "Sign out" }));
	await waitFor(() => expect(location.pathname).toBe("/sign-in"));
	expect(cache.getQueryData(["account"])).toBeUndefined();
	expect(cache.getQueryData(["classes"])).toBeUndefined();
});
test("an expired recovery link displays the provider error", async () => {
	history.replaceState(null, "", "/reset-password?token=expired-fixture");
	mocks.reset.mockResolvedValue({ error: { message: "Link expired" } });
	const user = userEvent.setup();
	render(<SignIn reset />);
	await user.type(screen.getByLabelText("Password"), "replacement123");
	await user.click(screen.getByRole("button", { name: "Set new password" }));
	expect(await screen.findByText("Link expired")).toBeDefined();
});
test("requests recovery without exposing account existence", async () => {
	const user = userEvent.setup();
	mocks.recover.mockResolvedValue({ error: null });
	render(<SignIn initialMode="recover" />);
	await user.type(screen.getByLabelText("Email"), "sam@example.test");
	await user.click(screen.getByRole("button", { name: "Forgot password" }));
	expect(
		await screen.findByText(/If the address has an account/),
	).toBeDefined();
});
test("shows a recovery service error and allows another request", async () => {
	const user = userEvent.setup();
	mocks.recover
		.mockResolvedValueOnce({
			error: { message: "Recovery is temporarily unavailable." },
		})
		.mockResolvedValueOnce({ error: null });
	render(<SignIn initialMode="recover" />);
	await user.type(screen.getByLabelText("Email"), "sam@example.test");
	const submit = screen.getByRole("button", { name: "Forgot password" });
	await user.click(submit);
	expect((await screen.findByRole("alert")).textContent).toBe(
		"Recovery is temporarily unavailable.",
	);
	await user.click(submit);
	expect(
		await screen.findByText(/If the address has an account/),
	).toBeDefined();
});
test.each(["student", "teacher"])(
	"active %s sees their role-specific class controls",
	async (role) => {
		mocks.api.mockImplementation(async (path) =>
			path === "account"
				? {
						status: "active",
						role,
						email: "user@example.test",
						displayName: "Casey",
						organization: { name: "School", isManager: false },
					}
				: [],
		);
		const cache = new QueryClient({
			defaultOptions: { queries: { retry: false } },
		});
		render(
			<QueryClientProvider client={cache}>
				<Dashboard name="Casey" />
			</QueryClientProvider>,
		);
		expect(
			await screen.findByRole("heading", {
				name: role === "student" ? "Student dashboard" : "Teacher dashboard",
			}),
		).toBeDefined();
		if (role === "student") {
			expect(screen.getByRole("heading", { name: "My classes" })).toBeDefined();
		} else {
			expect(screen.getByRole("button", { name: "My Courses" })).toBeDefined();
			expect(
				screen.queryByRole("heading", { name: "Your classes" }),
			).toBeNull();
		}
		const user = userEvent.setup();
		expect(screen.queryByLabelText("Display name")).toBeNull();
		await user.click(screen.getByRole("button", { name: "Account menu" }));
		const menu = within(await screen.findByRole("menu"));
		expect(menu.getByText("user@example.test")).toBeDefined();
		expect(
			menu.getByText(role === "teacher" ? "Teacher" : "Student"),
		).toBeDefined();
		expect(
			screen.queryByRole("menuitem", { name: "Organization management" }),
		).toBeNull();
		await user.click(await screen.findByRole("menuitem", { name: "Profile" }));
		expect(location.pathname).toBe("/account/settings");
		const breadcrumb = within(
			screen.getByRole("navigation", { name: "Breadcrumb" }),
		);
		expect(
			breadcrumb.getByRole("link", { name: "Overview" }).getAttribute("href"),
		).toBe("/dashboard");
		expect(
			within(screen.getByRole("region", { name: "Account details" })).getByText(
				"user@example.test",
			),
		).toBeDefined();
		await user.clear(await screen.findByLabelText("Display name"));
		await user.type(screen.getByLabelText("Display name"), "New name");
		await user.click(screen.getByRole("button", { name: "Save profile" }));
		await waitFor(() =>
			expect(mocks.api).toHaveBeenCalledWith("account", "PATCH", {
				displayName: "New name",
			}),
		);
	},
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
			<Dashboard name="Sample Teacher" />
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

test("Android browser sign-in resumes the handoff when Neon returns a session without a redirect", async () => {
	const user = userEvent.setup();
	const onOAuthSignedIn = vi.fn();
	mocks.verify.mockResolvedValue({ data: {}, error: null });
	render(
		<SignIn oauthQuery="state=fixture" onOAuthSignedIn={onOAuthSignedIn} />,
	);
	await user.type(screen.getByLabelText("Email"), "sam@example.test");
	await user.type(screen.getByLabelText("Password"), "synthetic123");
	await user.click(screen.getByRole("button", { name: "Sign in" }));
	await waitFor(() => expect(onOAuthSignedIn).toHaveBeenCalledOnce());
});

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
			<Dashboard name="Casey" />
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

test.each(["classes", "organization/directory"])(
	"hides cached records after %s access is revoked",
	async (resource) => {
		const cache = new QueryClient({
			defaultOptions: { queries: { retry: false } },
		});
		const isClasses = resource === "classes";
		history.replaceState(
			null,
			"",
			isClasses ? "/classes/private" : "/organization/settings",
		);
		cache.setQueryData(
			[isClasses ? "classes" : "directory"],
			isClasses
				? [{ id: "private", name: "Private class", term: "Fall" }]
				: {
						organization: { name: "Private school", description: "" },
						people: [],
						classes: [],
					},
		);
		mocks.api.mockImplementation(async (path) => {
			if (path === resource) throw new ApiError(403);
			if (path.startsWith("courses/catalog?")) return catalogFixture(path, []);
			return {
				status: "active",
				role: "teacher",
				organization: { isManager: true },
			};
		});
		render(
			<QueryClientProvider client={cache}>
				<Dashboard name="Casey" />
			</QueryClientProvider>,
		);
		expect((await screen.findByRole("alert")).textContent).toContain(
			isClasses ? "access to this class" : "access to this page",
		);
		await waitFor(() =>
			expect(
				cache.getQueryData([isClasses ? "classes" : "directory"]),
			).toBeUndefined(),
		);
		expect(mocks.logout).not.toHaveBeenCalled();
		if (isClasses) {
			await userEvent.click(
				screen.getByRole("button", { name: "Back to courses" }),
			);
			expect(location.pathname).toBe("/courses");
		}
		expect(screen.queryAllByText("Private class")).toHaveLength(0);
		expect(screen.queryByDisplayValue("Private school")).toBeNull();
	},
);

test("an expired API session clears protected data and redirects to sign-in", async () => {
	history.replaceState(null, "", "/classes/class-1");
	const cache = new QueryClient({
		defaultOptions: { queries: { retry: false } },
	});
	cache.setQueryData(["directory"], { private: true });
	mocks.api.mockRejectedValue(new ApiError(401));
	mocks.logout.mockRejectedValue(new Error("Offline"));
	render(
		<QueryClientProvider client={cache}>
			<Dashboard name="Casey" />
		</QueryClientProvider>,
	);
	await waitFor(() => expect(location.pathname).toBe("/sign-in"));
	expect(history.state.sessionExpired).toBe(true);
	expect(cache.getQueryData(["directory"])).toBeUndefined();
});

test.each([
	["courses/catalog?offset=0&limit=10", "/courses", "courseCatalog"],
	["classes?archived=true", "/archived-classes", "archivedClasses"],
])("handles an expired session from %s", async (resource, route, key) => {
	mocks.logout.mockResolvedValue({});
	history.replaceState(null, "", route);
	const cache = new QueryClient({
		defaultOptions: { queries: { retry: false } },
	});
	cache.setQueryData([key], []);
	mocks.api.mockImplementation(async (path) => {
		if (path === resource) throw new ApiError(401);
		if (path === "account")
			return {
				status: "active",
				role: "teacher",
				organization: { name: "School" },
			};
		return [];
	});
	render(
		<QueryClientProvider client={cache}>
			<Dashboard name="Casey" />
		</QueryClientProvider>,
	);
	await waitFor(() => expect(location.pathname).toBe("/sign-in"));
	expect(cache.getQueryData([key])).toBeUndefined();
});

test("redirects the old teacher classes route to My Courses", async () => {
	history.replaceState(null, "", "/classes");
	mocks.api.mockImplementation(async (path) =>
		path === "account"
			? { status: "active", role: "teacher", organization: { name: "School" } }
			: path.startsWith("courses/catalog?")
				? catalogFixture(path, [])
				: [],
	);
	render(
		<QueryClientProvider client={new QueryClient()}>
			<Dashboard name="Casey" />
		</QueryClientProvider>,
	);
	await waitFor(() => expect(location.pathname).toBe("/courses"));
	expect(
		await screen.findByRole("heading", { name: "My Courses" }),
	).toBeDefined();
});

test("a teacher can edit, archive and republish a class opened directly", async () => {
	const classroom = {
		id: "class-1",
		courseId: "course-1",
		name: "Site inspection",
		term: "Term 1",
	};
	let archived = false;
	mocks.api.mockImplementation(async (path, method) => {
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
			<Dashboard name="Casey" />
		</QueryClientProvider>,
	);
	const settings = await screen.findByRole("complementary", {
		name: "Class settings",
	});
	const name = within(settings).getByRole("textbox", { name: "Class name" });
	expect(screen.getByRole("region", { name: "Class access" })).toBeDefined();
	expect(name).toHaveProperty("readOnly", true);
	await user.type(screen.getByRole("textbox", { name: /stub code/i }), "749");
	const edit = within(
		screen
			.getByRole("button", { name: "Save class details" })
			.closest("form") as HTMLFormElement,
	);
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
		screen.getByRole("button", { name: "Back to archived classes" }),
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
		if (path === "courses") return courses;
		if (path.startsWith("courses/catalog?"))
			return catalogFixture(path, courses);
		if (path === "classes" && method === "POST")
			return { id: "class-1", joinCode: "DEMO3401" };
		return [];
	});
	render(
		<QueryClientProvider client={new QueryClient()}>
			<Dashboard name="Sample Teacher" />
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

test("a teacher opens My Courses and starts a class from a course card without organization management", async () => {
	mocks.api.mockImplementation(async (path) => {
		if (path === "account")
			return {
				status: "active",
				role: "teacher",
				organization: { name: "School", isManager: false },
			};
		if (path === "courses" || path.startsWith("courses/catalog?")) {
			const courses = [
				{
					id: "course-1",
					title: "Occupational Safety and Health",
					code: "ENGG 1030",
				},
			];
			return path === "courses" ? courses : catalogFixture(path, courses);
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
			<Dashboard name="Sample Teacher" />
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
		await screen.findByRole("heading", { name: "Class offerings" }),
	).toBeDefined();
	expect(await screen.findByText(/Stub 749/)).toBeDefined();
	expect(
		screen.getByRole("link", { name: "Go to class" }).getAttribute("href"),
	).toBe("/classes/class-1");
	await user.click(
		screen.getByRole("button", { name: "Create class for this course" }),
	);
	const form = within(screen.getByRole("dialog", { name: "Create class" }));
	expect(form.getByText("Occupational Safety and Health")).toBeDefined();
	expect(form.queryByLabelText("Course title")).toBeNull();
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
			<Dashboard name="Sample Student" />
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
			<Dashboard name="Casey" />
		</QueryClientProvider>,
	);
	await user.click(
		await screen.findByRole("button", { name: "Students", exact: true }),
	);
	await user.click(screen.getByRole("button", { name: "Requests (2)" }));
	await user.click(
		screen.getByRole("button", { name: "Approve enrollment for Sam" }),
	);
	await user.click(
		await screen.findByRole("button", { name: "Deny enrollment for Lee" }),
	);
	await user.click(
		within(screen.getByRole("alertdialog")).getByRole("button", {
			name: "Deny enrollment",
		}),
	);
	expect(await screen.findByText("No pending requests.")).toBeDefined();
	await user.click(screen.getByRole("button", { name: "People" }));
	await user.click(
		await screen.findByRole("button", { name: "Revoke access for Sam" }),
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
		screen.getByRole("button", { name: "Revoke access for Sam" }),
	);
	await user.click(
		within(screen.getByRole("alertdialog")).getByRole("button", {
			name: "Revoke access",
		}),
	);
	await waitFor(() =>
		expect(
			screen.queryByRole("button", { name: "Revoke access for Sam" }),
		).toBeNull(),
	);
	expect(mocks.api).toHaveBeenCalledWith(
		"classes/class-1/enrollments/sam/revoke",
		"POST",
		undefined,
	);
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
			<Dashboard name="Casey" />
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

test("an organization manager can edit a course and dismiss the save notification", async () => {
	const course = {
		id: "course-1",
		title: "Safety essentials",
		code: "ENGG 1030",
	};
	mocks.api.mockImplementation(async (path, method, body) => {
		if (path === "account")
			return {
				role: "teacher",
				status: "active",
				organization: { name: "School", isManager: true },
			};
		if (path === "courses") return [course];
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
			<Dashboard name="Casey" />
		</QueryClientProvider>,
	);
	const row = within(
		await screen.findByRole("row", { name: /Safety essentials/ }),
	);
	expect(
		row.getByRole("button", { name: "Create class for Safety essentials" }),
	).toBeDefined();
	await user.click(
		row.getByRole("button", { name: "Edit course Safety essentials" }),
	);
	const dialog = within(screen.getByRole("dialog", { name: "Edit course" }));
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
		await screen.findByRole("complementary", { name: "Course actions" }),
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

function catalogFixture(
	path: string,
	courses: { id: string; title: string; code?: string }[],
) {
	const params = new URLSearchParams(path.split("?")[1]);
	const offset = Number(params.get("offset"));
	const limit = Number(params.get("limit"));
	return {
		items: courses
			.slice(offset, offset + limit)
			.map((course) => ({ ...course, activeClassCount: 0 })),
		total: courses.length,
		offset,
		limit,
	};
}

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
			<Dashboard name="Casey" />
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
			<Dashboard name="Casey" />
		</QueryClientProvider>,
	);
	expect(await screen.findByText("Loading courses...")).toBeDefined();
	expect(screen.queryByRole("table", { name: "All courses" })).toBeNull();
	rejectFirst(new ApiError(500));
	expect(await screen.findByRole("alert")).toHaveProperty(
		"textContent",
		"Courses could not be loaded.",
	);
	await user.click(screen.getByRole("button", { name: "Retry" }));
	expect(
		await screen.findByRole("link", { name: "Recovered course" }),
	).toBeDefined();
	expect(screen.queryByRole("alert")).toBeNull();
});
