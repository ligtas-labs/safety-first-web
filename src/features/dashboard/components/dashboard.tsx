import { useQuery, useQueryClient } from "@tanstack/react-query";

import { Archive, ArrowLeft, Pencil, Plus, X } from "lucide-react";

import {
	type FormEvent,
	type MouseEvent,
	useEffect,
	useRef,
	useState,
} from "react";

import { z } from "zod";

import { LoadError, LoadingState } from "@/components/shared/loading";

import { Badge, Button, Input } from "@/components/ui";

import { CharacterLimit } from "@/components/ui/character-limit";

import {
	DashboardLayout,
	studentPages,
	teacherPages,
} from "@/layouts/DashboardLayout";

import { ApiError, api, auth } from "@/lib/auth-client";

import { navigate, usePathname } from "@/lib/client-navigation";

import { requestedTeacherSignup } from "@/lib/signup-intent";

import { AccountMenu } from "./account-menu";
import { AccountSettings } from "./account-settings";

import { ClassCard } from "./class-card";
import { formatClassDates } from "./class-dates";
import { ClassRoster } from "./class-roster";
import { ConfirmClassAction } from "./confirm-class-action";
import { type Course, CourseCatalog, useCourseCatalog } from "./course-catalog";
import { DashboardBreadcrumb } from "./dashboard-breadcrumb";

import { OrganizationDirectory } from "./organization-directory";

type Org = { id: string; name: string; description: string };

type Account = {
	status: string;

	id?: string;

	role?: "student" | "teacher";

	displayName?: string;

	email?: string;

	organization?: { name: string; isManager: boolean };
};

type Person = { id: string; displayName: string; role: string };

export type ClassRow = {
	archived?: boolean;

	courseId?: string;

	courseCode?: string;

	stubCode?: string;

	joinCode?: string | null;

	codeExpiresAt?: string | null;

	teacherName?: string;

	id: string;

	name: string;

	term: string;

	startsOn?: string;

	endsOn?: string;

	status?: string;

	requests?: { id: string; displayName: string }[];

	roster?: { id: string; displayName: string }[];
};

type Directory = {
	organization: { name: string; description: string };

	people: Person[];

	classes: {
		id: string;

		name: string;

		teacherName: string;

		roster: Person[];
	}[];
};

const fieldMessages = new WeakMap<HTMLElement, HTMLParagraphElement>();

let fieldMessageId = 0;

function clearFieldMessage(field: HTMLElement) {
	const message = fieldMessages.get(field);

	if (!message) return;

	const descriptions = (field.getAttribute("aria-describedby") ?? "")

		.split(/\s+/)

		.filter((id) => id && id !== message.id);

	if (descriptions.length)
		field.setAttribute("aria-describedby", descriptions.join(" "));
	else field.removeAttribute("aria-describedby");

	field.removeAttribute("aria-invalid");

	message.remove();

	fieldMessages.delete(field);
}

function showFieldError(
	control: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement,

	text: string,
) {
	const message = document.createElement("p");

	message.id = `dashboard-field-error-${++fieldMessageId}`;

	message.className = "dashboard-field-error";

	message.setAttribute("role", "alert");

	message.textContent = text;

	(
		control.closest("[data-character-limit]") ??
		control.labels?.[0] ??
		control
	).after(message);

	fieldMessages.set(control, message);

	control.setAttribute("aria-invalid", "true");

	control.setAttribute(
		"aria-describedby",

		[control.getAttribute("aria-describedby"), message.id]

			.filter(Boolean)

			.join(" "),
	);
}

function clearFieldError(event: FormEvent<HTMLFormElement>) {
	if (event.target instanceof HTMLElement) clearFieldMessage(event.target);
}

function formValues(
	event: FormEvent<HTMLFormElement>,

	report: (error: string) => void,
) {
	event.preventDefault();

	const form = event.currentTarget;

	const values = Object.fromEntries(new FormData(form));

	const shape: Record<string, z.ZodType> = {};

	const controls = Array.from(form.elements)

		.filter(
			(control) =>
				control instanceof HTMLInputElement ||
				control instanceof HTMLSelectElement ||
				control instanceof HTMLTextAreaElement,
		)

		.filter((control) => control.name && !control.disabled);

	for (const control of controls) {
		clearFieldMessage(control);

		const label = control.labels?.[0]?.textContent?.trim() || "This field";

		let field = z.string();

		if (control.required) field = field.trim().min(1, `${label} is required.`);

		if ("maxLength" in control && control.maxLength > 0)
			field = field.max(control.maxLength, `${label} is too long.`);

		if (control instanceof HTMLInputElement && control.type === "email")
			field = field.trim().email("Enter a valid email address.");

		if (control.name === "code" && form.id === "class-enrollment-form")
			field = field.refine(
				(value) => !value || /^[A-Za-z0-9-]+$/.test(value),

				"Use only letters, numbers, and hyphens.",
			);

		shape[control.name] =
			control.name === "joinCodePrefix"
				? z

						.string()

						.regex(
							/^(?:[A-Za-z]{2,3})?$/,

							"Enter two or three letters for the prefix.",
						)
				: field;
	}

	const result = z

		.object(shape)

		.superRefine((data, ctx) => {
			const startsOn = data.startsOn;

			const endsOn = data.endsOn;

			if (typeof startsOn !== "string" || typeof endsOn !== "string") return;

			if (startsOn && endsOn && endsOn < startsOn) {
				ctx.addIssue({
					code: "custom",

					path: ["endsOn"],

					message: "End date must be on or after the start date.",
				});
			} else if (Boolean(startsOn) !== Boolean(endsOn)) {
				ctx.addIssue({
					code: "custom",

					path: [startsOn ? "endsOn" : "startsOn"],

					message: "Choose a start date and an end date.",
				});
			}
		})

		.safeParse(values);

	if (!result.success) {
		const invalid = controls.filter((control) =>
			result.error.issues.some((issue) => issue.path[0] === control.name),
		);

		for (const control of invalid) {
			const issue = result.error.issues.find(
				(item) => item.path[0] === control.name,
			);

			showFieldError(control, issue?.message ?? "Check this field.");
		}

		report("");

		invalid[0]?.focus();

		return null;
	}

	report("");

	return values;
}

function classDateRange(
	startsOn: FormDataEntryValue,

	endsOn: FormDataEntryValue,
) {
	// Keep the term label for API versions that predate structured dates.

	return { startsOn, endsOn, term: `${startsOn} to ${endsOn}` };
}

function ClassDateFields({
	prefix,

	classroom,
}: {
	prefix: string;

	classroom?: ClassRow;
}) {
	return (
		<div className="class-schedule-fields">
			<div>
				<label htmlFor={`${prefix}-start`}>
					Start date
					<Input
						id={`${prefix}-start`}
						name="startsOn"
						type="date"
						defaultValue={classroom?.startsOn}
						required={!classroom || Boolean(classroom.startsOn)}
					/>
				</label>
			</div>
			<div>
				<label htmlFor={`${prefix}-end`}>
					End date
					<Input
						id={`${prefix}-end`}
						name="endsOn"
						type="date"
						defaultValue={classroom?.endsOn}
						required={!classroom || Boolean(classroom.endsOn)}
					/>
				</label>
			</div>
		</div>
	);
}

function detailsFields(org?: { name: string; description: string }) {
	return (
		<>
			<div>
				<label htmlFor="dashboard-field-1">Organization name</label>
				<Input
					id="dashboard-field-1"
					required
					name="name"
					maxLength={160}
					defaultValue={org?.name}
				/>
			</div>
			<div>
				<label htmlFor="dashboard-field-2">Description</label>
				<CharacterLimit maxLength={2000} defaultValue={org?.description}>
					{(describedBy) => (
						<textarea
							id="dashboard-field-2"
							aria-describedby={describedBy}
							required
							name="description"
							maxLength={2000}
							defaultValue={org?.description}
						/>
					)}
				</CharacterLimit>
			</div>
		</>
	);
}

export function Dashboard({ name, email }: { name: string; email?: string }) {
	const cache = useQueryClient();

	const path = usePathname();

	const accountSettings = path === "/account/settings";

	const organizationSettings = path === "/organization/settings";

	const classList = path === "/classes";

	const [classesOpen, setClassesOpen] = useState(false);

	const showClasses = classesOpen || classList;

	const overview = [
		"/dashboard",

		"/",

		"/sign-in",

		"/sign-up",

		"/invite",
	].includes(path);

	const detail = path.startsWith("/classes/");

	const classDialog = useRef<HTMLDialogElement>(null);

	const courseDialog = useRef<HTMLDialogElement>(null);

	const studentsPage = path === "/students";

	const coursesPage = path === "/courses";

	const archivePage = path === "/archived-classes";

	const courseDetail = path.startsWith("/courses/");

	const [message, setMessage] = useState("");

	const [noticePaused, setNoticePaused] = useState(false);

	useEffect(() => {
		if (!message || noticePaused) return;

		const timer = window.setTimeout(() => setMessage(""), 8000);

		return () => window.clearTimeout(timer);
	}, [message, noticePaused]);

	const [createClassError, setCreateClassError] = useState("");

	const [courseError, setCourseError] = useState("");

	const [editingCourse, setEditingCourse] = useState<Course>();

	const [classFormCourse, setClassFormCourse] = useState<Course>();

	const [editClassError, setEditClassError] = useState("");

	const [busy, setBusy] = useState(false);

	const [rosterClassId, setRosterClassId] = useState<string>();

	const [locked, setLocked] = useState(false);

	const [invite] = useState(() =>
		location.pathname === "/invite"
			? new URLSearchParams(location.hash.slice(1)).get("token")
			: null,
	);

	const account = useQuery({
		queryKey: ["account"],

		queryFn: () => api<Account>("account"),

		enabled: !locked,
	});

	const user = account.data;

	const active = user?.status === "active";

	const teacher = user?.role === "teacher";

	const isManager = !!user?.organization?.isManager;

	const organizations = useQuery({
		queryKey: ["organizations"],

		queryFn: () => api<Org[]>("account/organizations"),

		enabled: !!user && !active && !teacher && !locked,
	});

	const classes = useQuery({
		queryKey: ["classes"],

		queryFn: () => api<ClassRow[]>("classes"),

		enabled:
			active &&
			(detail ||
				showClasses ||
				overview ||
				((studentsPage || courseDetail) && teacher)) &&
			!locked,
	});

	const archivedClasses = useQuery({
		queryKey: ["archivedClasses"],

		queryFn: async () =>
			(await api<ClassRow[]>("classes?archived=true")).map((classroom) => ({
				...classroom,

				archived: true,
			})),

		enabled:
			active && !locked && (detail || (teacher ? archivePage : showClasses)),
	});

	const courses = useQuery({
		queryKey: ["courses"],

		queryFn: () => api<Course[]>("courses"),

		enabled: active && teacher && (showClasses || courseDetail) && !locked,
	});

	const catalog = useCourseCatalog(active && teacher && coursesPage && !locked);

	const directory = useQuery({
		queryKey: ["directory"],

		queryFn: () => api<Directory>("organization/directory"),

		enabled:
			teacher && (organizationSettings || studentsPage) && isManager && !locked,
	});

	const errors = [
		account.error,

		organizations.isEnabled ? organizations.error : null,

		classes.isEnabled ? classes.error : null,

		directory.isEnabled ? directory.error : null,
	];

	const authorizationErrors = [
		...errors,

		courses.isEnabled ? courses.error : null,
		catalog.query.isEnabled ? catalog.query.error : null,

		archivedClasses.isEnabled ? archivedClasses.error : null,
	];

	const denied = (status: number) =>
		authorizationErrors.find(
			(error) => error instanceof ApiError && error.status === status,
		);

	const err = denied(401) ?? denied(403) ?? errors.find(Boolean);

	const [expired, setExpired] = useState(false);

	const unauthorized = expired || !!denied(401);

	const forbidden = !!denied(403);

	useEffect(() => {
		if (!unauthorized) return;

		void cache.cancelQueries();

		cache.clear();

		history.replaceState({ sessionExpired: true }, "", "/sign-in");

		window.dispatchEvent(new PopStateEvent("popstate"));

		void auth?.signOut().catch(() => {});
	}, [cache, unauthorized]);

	useEffect(() => {
		if (!forbidden || unauthorized) return;

		for (const query of cache.getQueryCache().findAll()) {
			const { error, data } = query.state;

			if (
				error instanceof ApiError &&
				error.status === 403 &&
				data !== undefined
			) {
				query.setState({ data: undefined });
			}
		}
	});

	useEffect(() => {
		if (!active || !teacher || !classList || err) return;

		history.replaceState(history.state, "", "/courses");

		window.dispatchEvent(new PopStateEvent("popstate"));
	}, [active, classList, err, teacher]);

	async function signOut() {
		setLocked(true);

		setMessage("");

		setNoticePaused(false);

		try {
			const result = await auth?.signOut();

			if (result?.error) throw new Error();

			await cache.cancelQueries();

			cache.clear();

			history.replaceState(null, "", "/sign-in");
		} catch {
			setMessage("Session sign-out could not finish. Try again.");

			setLocked(false);
		}
	}

	async function change(
		path: string,

		body: unknown,

		method = "POST",

		done = "Saved.",

		reportError: (message: string, status?: number) => void = setMessage,
	) {
		setBusy(true);

		setMessage("");

		setNoticePaused(false);

		try {
			const result = await api<
				| {
						id?: string;

						joinCode?: string;

						codeExpiresAt?: string | null;

						status?: string;
				  }
				| undefined
			>(path, method, body);

			if (result?.id && result.joinCode) {
				const { id, joinCode, codeExpiresAt } = result;

				cache.setQueryData<ClassRow[]>(["classes"], (current) =>
					current?.map((row) =>
						row.id === id ? { ...row, joinCode, codeExpiresAt } : row,
					),
				);
			}

			setMessage(
				result?.joinCode
					? `Share this class code: ${result.joinCode}`
					: result?.status === "pending"
						? "Awaiting teacher approval."
						: result?.status === "approved"
							? "You are already enrolled in this class."
							: result?.status === "denied"
								? "Your enrollment request was denied."
								: result?.status === "revoked"
									? "Your enrollment was revoked. Contact your instructor."
									: done,
			);

			await cache.invalidateQueries();

			return true;
		} catch (e) {
			if (e instanceof ApiError && e.status === 401) {
				setExpired(true);

				return;
			}

			if (
				e instanceof ApiError &&
				e.status === 409 &&
				path.includes("/enrollments/")
			) {
				await cache.invalidateQueries({ queryKey: ["classes"] });

				reportError("This enrollment changed. The roster has been refreshed.");
			} else if (
				e instanceof ApiError &&
				e.status === 404 &&
				path.includes("/enrollments/")
			) {
				await cache.invalidateQueries({ queryKey: ["classes"] });

				reportError("This enrollment is no longer available.");
			} else {
				reportError(
					e instanceof Error ? e.message : "Unable to save.",

					e instanceof ApiError ? e.status : undefined,
				);
			}
		} finally {
			setBusy(false);
		}
	}

	if (unauthorized)
		return <LoadingState layout="brand" message="Returning to sign-in…" />;

	if (forbidden) {
		return (
			<div className="workspace">
				<DashboardBreadcrumb current="Access denied" />
				<h1>Access denied</h1>
				<p role="alert">
					{detail
						? "You don?t have access to this class."
						: "You don?t have access to this page."}
				</p>
				{detail && (
					<Button
						variant="outline"
						className="class-back"
						onClick={() => navigate(teacher ? "/courses" : "/classes")}
					>
						<ArrowLeft aria-hidden="true" size={16} />{" "}
						{teacher ? "Back to courses" : "Back to classes"}
					</Button>
				)}
				<Button onClick={() => cache.invalidateQueries()}>Retry</Button>
			</div>
		);
	}

	if (!user && !err && !message)
		return <LoadingState layout="brand" message="Loading your account..." />;

	if (
		user?.status === "needsOnboarding" &&
		email &&
		requestedTeacherSignup(email)
	) {
		return (
			<div className="workspace">
				<section>
					<header className="workspace-heading">
						<h1>Teacher access</h1>
					</header>
					<p>
						Ask your organization administrator to provision this email for
						teacher access, then sign in again.
					</p>
					<Button onClick={signOut}>Sign out</Button>
				</section>
			</div>
		);
	}

	const org = directory.data?.organization;

	const page = (teacher ? teacherPages : studentPages).find(
		(item) => item.path === path,
	);

	const selectedClass = [
		...(classes.data ?? []),

		...(archivedClasses.data ?? []),
	].find((row) => `/classes/${encodeURIComponent(row.id)}` === path);

	const selectedCourse = courses.data?.find(
		(course) => `/courses/${encodeURIComponent(course.id)}` === path,
	);

	const courseOfferings = selectedCourse
		? classes.data?.filter(
				(classroom) => classroom.courseId === selectedCourse.id,
			)
		: undefined;

	function openWorkspaceLink(event: MouseEvent<HTMLAnchorElement>) {
		if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
			return;

		event.preventDefault();

		navigate(event.currentTarget.pathname);
	}

	let heading = page?.label ?? "Page unavailable";

	if (!active) {
		heading = user
			? teacher
				? "Set up your organization"
				: "Choose your organization"
			: "Account";
	} else if (overview || classList) {
		heading = teacher ? "Teacher dashboard" : "Student dashboard";
	} else if (accountSettings) {
		heading = "Account settings";
	} else if (teacher && courseDetail) {
		heading = selectedCourse?.title ?? "Course details";
	} else if (detail) {
		heading = selectedClass?.name ?? "Class details";
	} else if (organizationSettings && teacher) {
		heading = "Organization management";
	}

	const breadcrumbParents = [{ label: "Overview", href: "/dashboard" }];
	let breadcrumbCurrent = heading;
	if (!active || overview) {
		breadcrumbParents.length = 0;
		if (active) breadcrumbCurrent = "Overview";
	} else if (teacher && courseDetail) {
		breadcrumbParents.push({ label: "My Courses", href: "/courses" });
	} else if (detail) {
		if (!teacher) {
			breadcrumbParents.push({ label: "My Classes", href: "/classes" });
		} else if (selectedClass?.archived) {
			breadcrumbParents.push({
				label: "Archived classes",
				href: "/archived-classes",
			});
		} else {
			breadcrumbParents.push({ label: "My Courses", href: "/courses" });
			if (selectedClass?.courseId) {
				const course = courses.data?.find(
					(item) => item.id === selectedClass.courseId,
				);
				breadcrumbParents.push({
					label: course?.title ?? "Course details",
					href: `/courses/${encodeURIComponent(selectedClass.courseId)}`,
				});
			}
		}
	} else if (classList && !teacher) {
		breadcrumbCurrent = "My Classes";
	}

	function submitDetails(
		event: FormEvent<HTMLFormElement>,

		endpoint: string,

		method = "POST",

		done?: string,
	) {
		const body = formValues(event, setMessage);

		if (body) void change(endpoint, body, method, done);
	}

	function openCourseForm(course?: Course) {
		const dialog = courseDialog.current;

		dialog?.querySelector("form")?.reset();

		dialog?.querySelectorAll("input").forEach(clearFieldMessage);

		setEditingCourse(course);

		setCourseError("");

		dialog?.showModal();
	}

	function openClassForm(course?: Course) {
		setMessage("");

		setCreateClassError("");

		setClassFormCourse(course);

		classDialog.current?.showModal();
	}

	function toggleClasses() {
		if (classList) {
			setClassesOpen(false);

			navigate("/dashboard");

			return;
		}

		setClassesOpen((open) => !open);
	}

	const accountRole = isManager
		? "Organization manager"
		: teacher
			? "Teacher"
			: user?.role === "student"
				? "Student"
				: undefined;

	const accountMenu = (
		collapsed: boolean,

		container?: import("react").RefObject<HTMLDialogElement | null>,
	) => (
		<AccountMenu
			organizationName={user?.organization?.name}
			canManageOrganization={isManager}
			name={user?.displayName ?? name}
			email={user?.email || email}
			active={active}
			role={accountRole}
			collapsed={collapsed}
			container={container}
			busy={locked}
			onSignOut={signOut}
		/>
	);

	return (
		<DashboardLayout
			teacher={teacher}
			path={overview ? "/dashboard" : path}
			onToggleClasses={active ? toggleClasses : undefined}
			classesPanel={
				active && showClasses ? (
					<aside
						id="classes-sheet"
						className="classes-sheet"
						aria-labelledby="classes-sheet-heading"
					>
						<div className="classes-sheet-content">
							<header className="class-section-heading">
								<h2 id="classes-sheet-heading">
									{teacher ? "My Courses" : "My classes"}
								</h2>
								<Button
									variant="outline"
									size="icon"
									aria-label={teacher ? "Close courses" : "Close classes"}
									onClick={toggleClasses}
								>
									<X aria-hidden="true" />
								</Button>
							</header>
							<div className="classes-sheet-scroll">
								{teacher ? (
									<>
										<Button
											variant="link"
											className="course-text-action"
											onClick={() => {
												setClassesOpen(false);

												navigate("/courses");
											}}
										>
											View all courses
										</Button>

										{courses.isPending && (
											<LoadingState layout="list" message="Loading courses…" />
										)}
										{courses.isError && (
											<LoadError
												message="Courses could not be loaded."
												onRetry={() => {
													void courses.refetch();
												}}
											/>
										)}
										{courses.data?.length === 0 && <p>No courses yet.</p>}
										<ul className="classes-sheet-list courses-sheet-list">
											{courses.data?.map((course) => (
												<li key={course.id}>
													<a
														href={`/courses/${encodeURIComponent(course.id)}`}
														onClick={openWorkspaceLink}
														aria-label={
															course.code
																? `${course.title} ${course.code}`
																: course.title
														}
														title={
															course.code
																? `${course.title} (${course.code})`
																: course.title
														}
													>
														<span className="course-sidebar-title">
															{course.title}
														</span>
														{course.code && (
															<span className="course-sidebar-code">
																{course.code}
															</span>
														)}
													</a>
												</li>
											))}
										</ul>
									</>
								) : (
									<>
										<Button onClick={() => openClassForm()}>
											Enter class code
										</Button>
										{classes.isPending && (
											<LoadingState layout="list" message="Loading classes…" />
										)}
										{classes.data?.length === 0 && <p>No classes yet.</p>}
										{Boolean(classes.data?.length) && (
											<ul className="classes-sheet-list">
												{classes.data?.map((classroom) => (
													<li key={classroom.id}>
														<a
															href={`/classes/${encodeURIComponent(classroom.id)}`}
															onClick={(event) => {
																if (
																	event.metaKey ||
																	event.ctrlKey ||
																	event.shiftKey ||
																	event.altKey
																)
																	return;

																event.preventDefault();

																navigate(event.currentTarget.pathname);
															}}
														>
															{classroom.name}
															{!teacher && classroom.teacherName && (
																<p>Instructor: {classroom.teacherName}</p>
															)}
															{(classroom.courseCode || classroom.stubCode) && (
																<p>
																	{[
																		classroom.courseCode,

																		classroom.stubCode &&
																			`Stub ${classroom.stubCode}`,
																	]

																		.filter(Boolean)

																		.join(" · ")}
																</p>
															)}
															<p>{formatClassDates(classroom)}</p>
														</a>
													</li>
												))}
											</ul>
										)}
										{Boolean(archivedClasses.data?.length) && (
											<>
												<h3 className="classes-sheet-archive-heading">
													<Archive size={17} aria-hidden="true" /> Archived
													classes
												</h3>
												<ul className="classes-sheet-list">
													{archivedClasses.data?.map((classroom) => (
														<li key={classroom.id}>
															<a
																className="archived-class-link"
																href={`/classes/${encodeURIComponent(classroom.id)}`}
																onClick={openWorkspaceLink}
															>
																{classroom.name}
																<p>{formatClassDates(classroom)} · Read-only</p>
															</a>
														</li>
													))}
												</ul>
											</>
										)}
									</>
								)}
							</div>
							{teacher && (
								<footer className="classes-sheet-footer">
									<Button
										variant="link"
										className="course-text-action"
										onClick={() => openCourseForm()}
									>
										<Plus size={16} aria-hidden="true" /> Add course
									</Button>
								</footer>
							)}
						</div>
					</aside>
				) : null
			}
			account={accountMenu}
		>
			<div className="workspace">
				<DashboardBreadcrumb
					current={breadcrumbCurrent}
					parents={breadcrumbParents}
					onNavigate={openWorkspaceLink}
				/>
				<header
					className={
						active && teacher && coursesPage
							? "workspace-heading course-catalog-heading"
							: active && teacher && courseDetail
								? "workspace-heading course-detail-heading"
								: "workspace-heading"
					}
				>
					{active && teacher && courseDetail && (
						<a
							className="course-back-link"
							href="/courses"
							onClick={openWorkspaceLink}
						>
							<ArrowLeft size={16} aria-hidden="true" /> Back to courses
						</a>
					)}
					<h1
						id="workspace-page-heading"
						title={
							active && teacher && courseDetail
								? selectedCourse?.title
								: undefined
						}
					>
						{heading}
					</h1>
					{active && teacher && courseDetail && selectedCourse?.code && (
						<Badge
							variant="secondary"
							className="course-detail-code"
							title={selectedCourse.code}
						>
							<span className="course-code-value">{selectedCourse.code}</span>
						</Badge>
					)}
					{active && teacher && coursesPage && (
						<Button onClick={() => openCourseForm()}>
							<Plus size={16} aria-hidden="true" /> Add course
						</Button>
					)}
				</header>
				{err && (
					<p role="alert">
						{err.message}{" "}
						<Button type="button" onClick={() => cache.invalidateQueries()}>
							Retry
						</Button>
					</p>
				)}

				{user && !active && (
					<section>
						{teacher ? (
							<>
								{invite && (
									<Button
										disabled={busy}
										type="button"
										onClick={() =>
											change("organization/invitations/accept", {
												token: invite,
											})
										}
									>
										Accept teacher invitation
									</Button>
								)}
								<form
									noValidate
									onInput={clearFieldError}
									onSubmit={(e) => submitDetails(e, "organization")}
								>
									{detailsFields()}
									<div>
										<label htmlFor="organization-prefix">
											Join-code prefix (optional)
										</label>
										<Input
											id="organization-prefix"
											name="joinCodePrefix"
											maxLength={3}
											minLength={2}
											pattern="[A-Za-z]{2,3}"
											placeholder="CPU"
										/>
									</div>
									<Button disabled={busy} type="submit">
										Create organization
									</Button>
								</form>
							</>
						) : (
							<form
								noValidate
								onInput={clearFieldError}
								onSubmit={(e) => submitDetails(e, "account/student")}
							>
								<div>
									<label htmlFor="dashboard-field-2">Display name</label>
									<Input
										id="dashboard-field-2"
										name="displayName"
										required
										maxLength={120}
										defaultValue={name}
									/>
								</div>
								<label>
									Organization
									<select name="organizationId" defaultValue="" required>
										<option value="" disabled>
											Select an organization
										</option>
										{organizations.data?.map((o) => (
											<option key={o.id} value={o.id}>
												{o.name} — {o.description}
											</option>
										))}
									</select>
								</label>
								<Button
									disabled={busy || !organizations.data?.length}
									type="submit"
								>
									Join organization
								</Button>
							</form>
						)}
					</section>
				)}
				{active && organizationSettings && teacher && (
					<Button
						type="button"
						variant="ghost"
						onClick={() => navigate("/dashboard")}
					>
						Back to dashboard
					</Button>
				)}
				{active && accountSettings && (
					<AccountSettings
						name={user.displayName ?? name}
						email={user.email || email}
						role={accountRole ?? "Member"}
						organization={user.organization?.name}
						busy={busy}
						onInput={clearFieldError}
						onSave={(event) => submitDetails(event, "account", "PATCH")}
					/>
				)}
				{active && detail && (
					<div className="class-detail">
						<Button
							variant="outline"
							className="class-back"
							onClick={() =>
								navigate(
									teacher
										? selectedClass?.archived
											? "/archived-classes"
											: selectedClass?.courseId
												? `/courses/${encodeURIComponent(selectedClass.courseId)}`
												: "/courses"
										: "/classes",
								)
							}
						>
							<ArrowLeft aria-hidden="true" size={16} />{" "}
							{teacher
								? selectedClass?.archived
									? "Back to archived classes"
									: selectedClass?.courseId
										? "Back to course"
										: "Back to courses"
								: "Back to classes"}
						</Button>
						{classes.isSuccess &&
							archivedClasses.isSuccess &&
							!selectedClass && <p>This class is unavailable.</p>}
						{!selectedClass &&
							(classes.isPending || archivedClasses.isPending) && (
								<LoadingState layout="detail" message="Loading class…" />
							)}
						{!selectedClass && archivedClasses.isError && (
							<LoadError
								message="Class details could not be loaded."
								onRetry={() => {
									void archivedClasses.refetch();
								}}
							/>
						)}
						{selectedClass && (
							<>
								{teacher && (
									<fieldset className="flex flex-wrap gap-2">
										<legend className="sr-only">Class views</legend>
										<Button
											aria-pressed={rosterClassId !== selectedClass.id}
											variant={
												rosterClassId !== selectedClass.id
													? "default"
													: "outline"
											}
											onClick={() => setRosterClassId(undefined)}
										>
											Class details
										</Button>
										<Button
											aria-pressed={rosterClassId === selectedClass.id}
											variant={
												rosterClassId === selectedClass.id
													? "default"
													: "outline"
											}
											onClick={() => setRosterClassId(selectedClass.id)}
										>
											Students
										</Button>
									</fieldset>
								)}
								{teacher && rosterClassId === selectedClass.id ? (
									<ClassRoster
										key={selectedClass.id}
										classroom={selectedClass}
										busy={busy}
										decide={(id, action) =>
											change(
												`classes/${selectedClass.id}/enrollments/${id}/${action}`,
												undefined,
												"POST",
												action === "approve"
													? "Enrollment approved."
													: action === "deny"
														? "Enrollment denied."
														: "Enrollment revoked.",
											)
										}
									/>
								) : (
									<div
										className="class-detail-workspace"
										data-has-settings={
											(teacher &&
												(!selectedClass.archived ||
													Boolean(selectedClass.courseId))) ||
											undefined
										}
									>
										<section
											className="class-detail-panel class-detail-main"
											aria-labelledby="class-workspace-heading"
										>
											<h2 id="class-workspace-heading">
												{selectedClass.archived
													? "Class details"
													: teacher
														? "Class access"
														: "Enrollment"}
											</h2>
											<ClassCard
												detail
												classroom={selectedClass}
												code={
													teacher
														? (selectedClass.joinCode ?? undefined)
														: undefined
												}
												teacher={teacher}
												busy={busy}
												generate={() =>
													change(
														`classes/${selectedClass.id}/join-code`,
														undefined,
													)
												}
												replaceCode={() =>
													change(
														`classes/${selectedClass.id}/join-code?replace=true`,
														undefined,
													)
												}
											/>
										</section>
										{teacher &&
											selectedClass?.archived &&
											selectedClass.courseId && (
												<aside
													className="class-detail-panel class-detail-settings"
													aria-labelledby="class-republish-heading"
												>
													<h2 id="class-republish-heading">Republish class</h2>
													<p>
														Republishing makes the class active again. Extend
														the end date if the class has ended.
													</p>
													<form
														noValidate
														onInput={clearFieldError}
														onSubmit={(event) => {
															const values = formValues(
																event,
																setEditClassError,
															);

															const today = new Intl.DateTimeFormat("sv-SE", {
																timeZone: "Asia/Manila",
															}).format(new Date());

															const end =
																values?.endsOn || selectedClass.endsOn;

															if (end && String(end) < today) {
																setEditClassError(
																	"Choose an end date on or after today to republish this class.",
																);

																return;
															}

															if (values)
																void change(
																	`classes/${selectedClass.id}/republish`,

																	{ endsOn: values.endsOn || null },

																	"POST",

																	"Class republished.",

																	setEditClassError,
																);
														}}
													>
														<label htmlFor="republish-end-date">
															End date
															<Input
																id="republish-end-date"
																name="endsOn"
																type="date"
																defaultValue={selectedClass.endsOn}
															/>
														</label>
														{editClassError && (
															<p className="class-form-error" role="alert">
																{editClassError}
															</p>
														)}
														<Button type="submit" disabled={busy}>
															Republish class
														</Button>
													</form>
												</aside>
											)}
										{detail &&
											teacher &&
											selectedClass &&
											!selectedClass.archived && (
												<aside
													className="class-detail-panel class-detail-settings"
													aria-labelledby="class-settings-heading"
													key={selectedClass.id}
												>
													<h2 id="class-settings-heading">Class settings</h2>
													<form
														noValidate
														onInput={(event) => {
															clearFieldError(event);

															setEditClassError("");
														}}
														onSubmit={(event) => {
															const body = formValues(event, setEditClassError);

															if (!body) return;

															const { startsOn, endsOn, stubCode } = body;

															change(
																`classes/${selectedClass.id}`,

																startsOn
																	? { stubCode, startsOn, endsOn }
																	: { stubCode },

																"PATCH",

																"Class details saved.",

																setEditClassError,
															);
														}}
													>
														<div>
															<label htmlFor="edit-class-name">
																Class name
															</label>
															<Input
																id="edit-class-name"
																name="name"
																required
																maxLength={160}
																defaultValue={selectedClass.name}
																readOnly={Boolean(selectedClass.courseId)}
															/>
														</div>
														<div>
															<label htmlFor="edit-stub-code">
																Section / stub code{" "}
															</label>
															<Input
																id="edit-stub-code"
																name="stubCode"
																maxLength={40}
																defaultValue={selectedClass.stubCode}
															/>
														</div>
														<ClassDateFields
															prefix="edit-class"
															classroom={selectedClass}
														/>
														{editClassError && (
															<p className="class-form-error" role="alert">
																{editClassError}
															</p>
														)}
														<Button disabled={busy} type="submit">
															Save class details
														</Button>
													</form>
													<ConfirmClassAction
														label="Archive class"
														description="Archiving removes this class from active views and preserves its records."
														disabled={busy}
														onConfirm={() =>
															change(
																`classes/${selectedClass.id}/archive`,
																undefined,
																"POST",
																"Class archived.",
															)
														}
													/>
												</aside>
											)}
									</div>
								)}
							</>
						)}
					</div>
				)}
				{active &&
					organizationSettings &&
					teacher &&
					(isManager ? (
						<>
							{directory.isPending && (
								<LoadingState layout="form" message="Loading organization…" />
							)}
							{directory.data && (
								<section>
									<form
										noValidate
										onInput={clearFieldError}
										onSubmit={(e) => submitDetails(e, "organization", "PATCH")}
									>
										{detailsFields(org)}
										<Button disabled={busy} type="submit">
											Save organization
										</Button>
									</form>
									<form
										noValidate
										onInput={clearFieldError}
										onSubmit={(e) =>
											submitDetails(
												e,

												"organization/invitations",

												"POST",

												"Invitation sent.",
											)
										}
									>
										<label htmlFor="dashboard-field-7">
											Teacher email
											<Input
												id="dashboard-field-7"
												type="email"
												required
												name="email"
											/>
										</label>
										<Button disabled={busy} type="submit">
											Invite teacher
										</Button>
									</form>
									<OrganizationDirectory
										people={directory.data.people}
										classes={directory.data.classes}
									/>
								</section>
							)}
						</>
					) : (
						<section>
							<p>Only organization managers can access these settings.</p>
						</section>
					))}
				{active && teacher && archivePage && (
					<section aria-labelledby="workspace-page-heading">
						{archivedClasses.isPending && (
							<LoadingState
								layout="cards"
								message="Loading archived classes…"
							/>
						)}
						{archivedClasses.isError && (
							<LoadError
								message="Archived classes could not be loaded."
								onRetry={() => {
									void archivedClasses.refetch();
								}}
							/>
						)}
						{archivedClasses.data?.length === 0 && (
							<p className="empty-state">No archived classes yet.</p>
						)}
						{Boolean(archivedClasses.data?.length) && (
							<div className="class-tile-grid">
								{archivedClasses.data?.map((classroom) => (
									<ClassCard
										key={classroom.id}
										classroom={classroom}
										preview
										teacher
									/>
								))}
							</div>
						)}
					</section>
				)}
				{active && teacher && coursesPage && (
					<CourseCatalog
						catalog={catalog}
						organizationName={user.organization?.name}
						canEdit={isManager}
						onOpen={openWorkspaceLink}
						onCreateClass={openClassForm}
						onEdit={openCourseForm}
					/>
				)}
				{active && teacher && courseDetail && (
					<section
						className="teacher-courses"
						aria-labelledby="workspace-page-heading"
					>
						{courses.isPending && (
							<LoadingState layout="detail" message="Loading course…" />
						)}
						{courses.isError && (
							<LoadError
								message="Course could not be loaded."
								onRetry={() => {
									void courses.refetch();
								}}
							/>
						)}
						{courses.isSuccess && !selectedCourse && (
							<p>This course is unavailable.</p>
						)}
						{selectedCourse && (
							<div className="course-detail-workspace">
								<section
									className="course-offerings"
									aria-labelledby="course-offerings-heading"
								>
									<h2 id="course-offerings-heading">Class offerings</h2>
									{classes.isPending && (
										<LoadingState
											layout="cards"
											message="Loading class offerings..."
										/>
									)}
									{courseOfferings?.length === 0 && (
										<p className="empty-state">
											No active classes for this course yet.
										</p>
									)}
									{Boolean(courseOfferings?.length) && (
										<div className="class-tile-grid">
											{courseOfferings?.map((classroom) => (
												<ClassCard
													key={classroom.id}
													classroom={classroom}
													preview
													teacher
												/>
											))}
										</div>
									)}
								</section>
								<aside
									className="course-actions-card"
									aria-labelledby="course-actions-heading"
								>
									<h2 id="course-actions-heading">Course actions</h2>
									<Button onClick={() => openClassForm(selectedCourse)}>
										<Plus size={16} aria-hidden="true" /> Create class for this
										course
									</Button>
									{isManager && (
										<Button
											variant="outline"
											onClick={() => openCourseForm(selectedCourse)}
										>
											<Pencil size={15} aria-hidden="true" /> Edit course
										</Button>
									)}
								</aside>
							</div>
						)}
					</section>
				)}
				{active && !teacher && (overview || classList) && (
					<section aria-labelledby="dashboard-classes-heading">
						<div className="class-section-heading">
							<h2 id="dashboard-classes-heading">
								{teacher ? "Your classes" : "My classes"}
							</h2>
							<Button variant="outline" onClick={toggleClasses}>
								View all classes
							</Button>
						</div>
						{classes.isPending && (
							<LoadingState layout="cards" message="Loading classes…" />
						)}
						{classes.data?.length === 0 && <p>No classes yet.</p>}
						{Boolean(classes.data?.length) && (
							<div className="class-tile-grid">
								{classes.data?.slice(0, 2).map((classroom) => (
									<ClassCard
										key={classroom.id}
										classroom={{
											...classroom,

											teacherName:
												classroom.teacherName ??
												(teacher ? (user?.displayName ?? name) : undefined),
										}}
										preview
										teacher={teacher}
									/>
								))}
							</div>
						)}
					</section>
				)}
				{active && (
					<dialog
						ref={classDialog}
						aria-labelledby="class-dialog-title"
						className="class-dialog"
					>
						<h2 id="class-dialog-title">
							{teacher ? "Create class" : "Request class access"}
						</h2>
						<form
							id={teacher ? undefined : "class-enrollment-form"}
							noValidate
							onInput={(event) => {
								clearFieldError(event);

								setCreateClassError("");
							}}
							onSubmit={async (event) => {
								const form = event.currentTarget;

								const body = formValues(event, setCreateClassError);

								if (!body) return;

								const course = classFormCourse;

								if (teacher && !course) {
									setCreateClassError("Open a course card to create a class.");

									return;
								}

								const saved = await change(
									teacher ? "classes" : "classes/join",

									teacher
										? {
												name: course?.title,

												courseId: course?.id,

												stubCode: body.stubCode,

												...classDateRange(body.startsOn, body.endsOn),
											}
										: body,

									"POST",

									undefined,

									(message, status) => {
										const code = form.elements.namedItem("code");

										if (
											!teacher &&
											status === 400 &&
											code instanceof HTMLInputElement
										) {
											showFieldError(
												code,

												"Enter a valid join code for an active class in your organization.",
											);

											code.focus();
										} else setCreateClassError(message);
									},
								);

								if (saved) {
									form.reset();

									setClassFormCourse(undefined);

									classDialog.current?.close();
								}
							}}
						>
							{teacher ? (
								<>
									<p>{classFormCourse?.title}</p>
									<div>
										<label htmlFor="class-stub">
											Section / stub code (optional)
										</label>
										<Input
											id="class-stub"
											name="stubCode"
											maxLength={40}
											placeholder="749"
										/>
									</div>
									<ClassDateFields prefix="new-class" />
								</>
							) : (
								<div>
									<label htmlFor="new-class-code">Class code</label>
									<Input
										id="new-class-code"
										name="code"
										required
										maxLength={64}
									/>
								</div>
							)}
							{createClassError && (
								<p className="class-form-error" role="alert">
									{createClassError}
								</p>
							)}
							<div className="class-dialog-actions">
								<Button
									variant="ghost"
									type="button"
									onClick={() => classDialog.current?.close()}
								>
									Cancel
								</Button>
								<Button type="submit" disabled={busy}>
									{teacher ? "Create class" : "Request access"}
								</Button>
							</div>
						</form>
					</dialog>
				)}
				{active && teacher && (
					<dialog
						ref={courseDialog}
						aria-labelledby="create-course-title"
						className="class-dialog"
					>
						<h2 id="create-course-title">
							{editingCourse ? "Edit course" : "Create course"}
						</h2>
						<form
							key={editingCourse?.id ?? "new"}
							noValidate
							onInput={(event) => {
								clearFieldError(event);

								setCourseError("");
							}}
							onSubmit={async (event) => {
								const form = event.currentTarget;

								const body = formValues(event, setCourseError);

								if (!body) return;

								const { title, code } = body;

								const saved = await change(
									editingCourse ? `courses/${editingCourse.id}` : "courses",

									{ title, code },

									editingCourse ? "PATCH" : "POST",

									editingCourse ? "Course saved." : "Course created.",

									(message, status) => {
										const courseCode = form.elements.namedItem("code");

										if (
											status === 409 &&
											courseCode instanceof HTMLInputElement
										) {
											showFieldError(
												courseCode,

												"A course in your organization already uses this code.",
											);

											courseCode.focus();
										} else setCourseError(message);
									},
								);

								if (saved) {
									form.reset();

									courseDialog.current?.close();
								}
							}}
						>
							<div>
								<label htmlFor="new-course-title">Course title</label>
								<Input
									id="new-course-title"
									name="title"
									defaultValue={editingCourse?.title}
									maxLength={160}
									required
								/>
							</div>
							<div>
								<label htmlFor="new-course-code">Course code (optional)</label>
								<Input
									id="new-course-code"
									name="code"
									defaultValue={editingCourse?.code ?? ""}
									maxLength={40}
									placeholder="ENGG 1030"
								/>
							</div>
							{courseError && (
								<p className="class-form-error" role="alert">
									{courseError}
								</p>
							)}
							<div className="class-dialog-actions">
								<Button
									type="button"
									variant="ghost"
									onClick={() => courseDialog.current?.close()}
								>
									Cancel
								</Button>
								<Button type="submit" disabled={busy}>
									{editingCourse ? "Save course" : "Create course"}
								</Button>
							</div>
						</form>
					</dialog>
				)}
				{active && studentsPage && teacher && (
					<section>
						<p>Pending enrollment requests for your classes.</p>
						{classes.isPending && (
							<LoadingState layout="list" message="Loading students…" />
						)}
						{classes.isSuccess &&
							!classes.data.some((row) => row.requests?.length) && (
								<p>No pending requests.</p>
							)}
						{classes.data

							?.filter((row) => row.requests?.length)

							.map((row) => (
								<article key={row.id}>
									<h2>{row.name}</h2>
									<ul>
										{row.requests?.map((request) => (
											<li key={request.id}>{request.displayName}</li>
										))}
									</ul>
									<Button
										variant="link"
										onClick={() =>
											navigate(`/classes/${encodeURIComponent(row.id)}`)
										}
									>
										Manage enrollment
									</Button>
								</article>
							))}
						{isManager && directory.data && (
							<>
								<h2>Approved students</h2>
								{directory.data.classes

									.filter((row) =>
										classes.data?.some((owned) => owned.id === row.id),
									)

									.map((row) => (
										<article key={row.id}>
											<h3>{row.name}</h3>
											{row.roster.length ? (
												<ul>
													{row.roster.map((student) => (
														<li key={student.id}>{student.displayName}</li>
													))}
												</ul>
											) : (
												<p>No approved students.</p>
											)}
										</article>
									))}
							</>
						)}
					</section>
				)}
				{active && page && "placeholder" in page && (
					<section>
						<p>
							{path === "/modules"
								? "Modules will be listed here. Simulation practice takes place in the Safety First Android app."
								: path === "/training-manuals"
									? "Training manuals will be available to read here on the web."
									: "This page is not available yet."}
						</p>
						<Button variant="link" onClick={() => navigate("/dashboard")}>
							Back to overview
						</Button>
					</section>
				)}
				{active &&
					!overview &&
					!detail &&
					!(teacher && courseDetail) &&
					!accountSettings &&
					!page && (
						<section>
							<p>This page could not be found for your account.</p>
							<Button variant="link" onClick={() => navigate("/dashboard")}>
								Back to overview
							</Button>
						</section>
					)}
				{message && (
					<div className="workspace-notice">
						<p role="status">{message}</p>
						<Button
							type="button"
							variant="ghost"
							size="icon"
							aria-label="Dismiss notification"
							onFocus={() => setNoticePaused(true)}
							onBlur={() => setNoticePaused(false)}
							onClick={() => {
								setNoticePaused(false);

								setMessage("");
							}}
						>
							<X size={18} aria-hidden="true" />
						</Button>
					</div>
				)}
			</div>
		</DashboardLayout>
	);
}
