import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Plus, X } from "lucide-react";
import {
	type FormEvent,
	type MouseEvent,
	useEffect,
	useRef,
	useState,
} from "react";
import { LoadingState } from "@/components/shared/loading";
import { Badge, Button } from "@/components/ui";
import {
	DashboardLayout,
	studentPages,
	teacherPages,
} from "@/layouts/DashboardLayout";
import { ApiError, api, auth } from "@/lib/auth-client";
import { navigate, usePathname } from "@/lib/client-navigation";
import { requestedTeacherSignup } from "@/lib/signup-intent";
import type {
	Account,
	ClassRow,
	Course,
	Directory,
	Org,
} from "../dashboard-types";
import { ClassDialog } from "../forms/class-dialog";
import { CourseDialog } from "../forms/course-dialog";
import {
	clearFieldError,
	clearFieldMessage,
	formValues,
} from "../forms/form-validation";
import { AccountSettingsPage } from "../pages/account-settings-page";
import { ArchivedClassesPage } from "../pages/archived-classes-page";
import { ClassDetailPage } from "../pages/class-detail-page";
import { CourseCatalogPage } from "../pages/course-catalog-page";
import { CourseDetailPage } from "../pages/course-detail-page";
import { OrganizationSettingsPage } from "../pages/organization-settings-page";
import { OrganizationSetupPage } from "../pages/organization-setup-page";
import { StudentClassesPage } from "../pages/student-classes-page";
import { StudentsPage } from "../pages/students-page";
import { useCourseCatalog } from "../use-course-catalog";
import { AccountMenu } from "./account-menu";
import { ClassesSheet } from "./classes-sheet";
import { DashboardBreadcrumb } from "./dashboard-breadcrumb";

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
					<ClassesSheet
						teacher={teacher}
						toggleClasses={toggleClasses}
						setClassesOpen={setClassesOpen}
						courses={courses}
						classes={classes}
						archivedClasses={archivedClasses}
						openWorkspaceLink={openWorkspaceLink}
						openClassForm={openClassForm}
						openCourseForm={openCourseForm}
					/>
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
					<OrganizationSetupPage
						teacher={teacher}
						invite={invite}
						busy={busy}
						change={change}
						submitDetails={submitDetails}
						name={name}
						organizations={organizations}
					/>
				)}

				{active && accountSettings && (
					<AccountSettingsPage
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
					<ClassDetailPage
						classes={classes}
						archivedClasses={archivedClasses}
						selectedClass={selectedClass}
						teacher={teacher}
						rosterClassId={rosterClassId}
						setRosterClassId={setRosterClassId}
						busy={busy}
						change={change}
						editClassError={editClassError}
						setEditClassError={setEditClassError}
					/>
				)}
				{active && organizationSettings && teacher && (
					<OrganizationSettingsPage
						busy={busy}
						directory={directory}
						isManager={isManager}
						submitDetails={submitDetails}
					/>
				)}
				{active && teacher && archivePage && (
					<ArchivedClassesPage archivedClasses={archivedClasses} />
				)}
				{active && teacher && coursesPage && (
					<CourseCatalogPage
						catalog={catalog}
						organizationName={user.organization?.name}
						canEdit={isManager}
						onOpen={openWorkspaceLink}
						onCreateClass={openClassForm}
						onEdit={openCourseForm}
					/>
				)}
				{active && teacher && courseDetail && (
					<CourseDetailPage
						courses={courses}
						classes={classes}
						selectedCourse={selectedCourse}
						courseOfferings={courseOfferings}
						openClassForm={openClassForm}
						openCourseForm={openCourseForm}
						isManager={isManager}
					/>
				)}
				{active && !teacher && (overview || classList) && (
					<StudentClassesPage classes={classes} toggleClasses={toggleClasses} />
				)}
				{active && (
					<ClassDialog
						classDialog={classDialog}
						teacher={teacher}
						createClassError={createClassError}
						setCreateClassError={setCreateClassError}
						classFormCourse={classFormCourse}
						setClassFormCourse={setClassFormCourse}
						change={change}
						busy={busy}
					/>
				)}
				{active && teacher && (
					<CourseDialog
						courseDialog={courseDialog}
						editingCourse={editingCourse}
						courseError={courseError}
						setCourseError={setCourseError}
						change={change}
						busy={busy}
					/>
				)}
				{active && studentsPage && teacher && (
					<StudentsPage
						classes={classes}
						isManager={isManager}
						directory={directory}
					/>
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
