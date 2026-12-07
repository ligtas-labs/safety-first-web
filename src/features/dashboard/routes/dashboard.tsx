import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Plus, X } from "lucide-react";
import {
	type FormEvent,
	lazy,
	type MouseEvent,
	Suspense,
	useEffect,
	useState,
} from "react";
import { LoadingState } from "@/components/shared/loading";
import { Badge, Button } from "@/components/ui";
import { AccountMenu } from "@/features/account/components/account-menu";
import { AccountSettingsPage } from "@/features/account/pages/account-settings-page";
import { ClassDialog } from "@/features/classes/forms/class-dialog";
import { useClassDialog } from "@/features/classes/hooks/use-class-dialog";
import { ArchivedClassesPage } from "@/features/classes/pages/archived-classes-page";
import { StudentClassesPage } from "@/features/classes/pages/student-classes-page";
import { CourseDialog } from "@/features/courses/forms/course-dialog";
import { useCourseDialog } from "@/features/courses/hooks/use-course-dialog";
import { CourseDetailPage } from "@/features/courses/pages/course-detail-page";
import type { Course } from "@/features/courses/types/courses-types";
import { StudentsPage } from "@/features/enrollment/pages/students-page";
import { OrganizationSetupPage } from "@/features/organizations/pages/organization-setup-page";
import { usePathname } from "@/hooks/use-pathname";
import {
	DashboardLayout,
	studentPages,
	teacherPages,
} from "@/layouts/DashboardLayout";
import { navigate } from "@/lib/client-navigation";
import { clearFieldError, formValues } from "@/lib/forms/form-validation";
import { requestedTeacherSignup } from "@/lib/signup-intent";
import { ClassesSheet } from "../components/classes-sheet";
import { DashboardBreadcrumb } from "../components/dashboard-breadcrumb";

import { useDashboardActions } from "../hooks/use-dashboard-actions";
import { useDashboardQueries } from "../hooks/use-dashboard-queries";
import { getDashboardRoute } from "./dashboard-route";

const CourseCatalogPage = lazy(() =>
	import("@/features/courses/pages/course-catalog-page").then((module) => ({
		default: module.CourseCatalogPage,
	})),
);

const ClassDetailPage = lazy(() =>
	import("@/features/classes/pages/class-detail-page").then((module) => ({
		default: module.ClassDetailPage,
	})),
);

const OrganizationSettingsPage = lazy(() =>
	import("@/features/organizations/pages/organization-settings-page").then(
		(module) => ({
			default: module.OrganizationSettingsPage,
		}),
	),
);

export function Dashboard({ name, email }: { name: string; email?: string }) {
	const cache = useQueryClient();

	const path = usePathname();

	const route = getDashboardRoute(path);
	const {
		accountSettings,
		organizationSettings,
		classList,
		overview,
		detail,
		studentsPage,
		coursesPage,
		archivePage,
		courseDetail,
	} = route;
	const [classesOpen, setClassesOpen] = useState(false);
	const showClasses = classesOpen || classList;
	const {
		busy,
		change,
		expired,
		locked,
		message,
		setMessage,
		setNoticePaused,
		signOut,
	} = useDashboardActions();
	const {
		user,
		teacher,
		isManager,
		organizations,
		classes,
		archivedClasses,
		courses,
		catalog,
		directory,
		err,
		unauthorized,
		forbidden,
	} = useDashboardQueries(route, { expired, locked, showClasses });
	const active = user?.status === "active";

	const { openCourseForm, dialogProps: courseDialogProps } = useCourseDialog();

	const { openClassForm, dialogProps: classDialogProps } = useClassDialog(() =>
		setMessage(""),
	);

	const [editClassError, setEditClassError] = useState("");

	const [rosterClassId, setRosterClassId] = useState<string>();

	const [invite] = useState(() =>
		location.pathname === "/invite"
			? new URLSearchParams(location.hash.slice(1)).get("token")
			: null,
	);

	useEffect(() => {
		if (!active || !teacher || !classList || err) return;

		history.replaceState(history.state, "", "/courses");

		window.dispatchEvent(new PopStateEvent("popstate"));
	}, [active, classList, err, teacher]);

	async function changeCoursePublication(
		course: Course,
		returnToCatalog = false,
	) {
		const action = course.unpublished ? "publish" : "unpublish";
		const saved = await change(
			`courses/${encodeURIComponent(course.id)}/${action}`,
			undefined,
			"POST",
			course.unpublished ? "Course published." : "Course unpublished.",
			(message, status) =>
				setMessage(
					status === 409 && action === "unpublish"
						? "Archive the active class offerings before unpublishing this course."
						: message,
				),
			() =>
				Promise.all([
					cache.invalidateQueries({ queryKey: ["courses"] }),
					cache.invalidateQueries({ queryKey: ["courseCatalog"] }),
				]),
		);
		if (saved && returnToCatalog) {
			catalog.updateFilters({
				unpublished: !course.unpublished,
				activity: "all",
			});
			navigate("/courses");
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
	} else if (classList && !teacher) {
		heading = "My Classes";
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
					<Suspense
						fallback={<LoadingState layout="detail" message="Loading class…" />}
					>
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
					</Suspense>
				)}
				{active && organizationSettings && teacher && (
					<Suspense
						fallback={
							<LoadingState layout="form" message="Loading organization…" />
						}
					>
						<OrganizationSettingsPage
							busy={busy}
							directory={directory}
							isManager={isManager}
							submitDetails={submitDetails}
						/>
					</Suspense>
				)}
				{active && teacher && archivePage && (
					<ArchivedClassesPage archivedClasses={archivedClasses} />
				)}
				{active && teacher && coursesPage && (
					<Suspense
						fallback={
							<LoadingState layout="table" message="Loading courses..." />
						}
					>
						<CourseCatalogPage
							catalog={catalog}
							organizationName={user.organization?.name}
							canEdit={isManager}
							onOpen={openWorkspaceLink}
							onCreateClass={openClassForm}
							onEdit={openCourseForm}
							busy={busy}
							onPublicationChange={changeCoursePublication}
						/>
					</Suspense>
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
						busy={busy}
						onPublicationChange={(course) =>
							void changeCoursePublication(course, true)
						}
					/>
				)}
				{active && !teacher && (overview || classList) && (
					<StudentClassesPage
						classes={classes}
						archivedClasses={archivedClasses}
						classList={classList}
						onJoin={() => openClassForm()}
						onOpen={openWorkspaceLink}
						toggleClasses={toggleClasses}
					/>
				)}
				{active && (
					<ClassDialog
						{...classDialogProps}
						teacher={teacher}
						change={change}
						busy={busy}
					/>
				)}
				{active && teacher && (
					<CourseDialog {...courseDialogProps} change={change} busy={busy} />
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
