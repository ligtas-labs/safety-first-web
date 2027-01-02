import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, X } from "lucide-react";
import {
	type FormEvent,
	type MouseEvent,
	Suspense,
	useEffect,
	useState,
} from "react";
import { LoadingState } from "@/components/shared/loading";
import { useErrorToast } from "@/components/shared/notifications";
import { Badge, Button } from "@/components/ui";
import {
	AccountMenu,
	AccountSettingsPage,
	updateAccount,
} from "@/features/account";
import {
	ClassDetailPage,
	ClassDialog,
	StudentClassesPage,
	TeacherClassesPage,
	useClassDialog,
} from "@/features/classes";
import { parseClassInviteSearch } from "@/features/classes/utils/class-invite-link";
import {
	CourseCatalogPage,
	CourseDetailPage,
	CourseDialog,
	useCourseDialog,
	useCoursePublication,
} from "@/features/courses";
import { StudentsPage } from "@/features/enrollment";
import {
	OrganizationSettingsPage,
	OrganizationSetupPage,
} from "@/features/organizations";
import { OrganizationActivity } from "@/features/organizations/components/organization-activity";
import { TeacherAccess } from "@/features/organizations/components/teacher-access";
import { OrganizationMembersPage } from "@/features/organizations/pages/organization-members-page";
import { PlatformDashboard } from "@/features/organizations/pages/platform-dashboard";
import { TeacherSchoolRequest } from "@/features/organizations/pages/teacher-school-request";
import { usePathname, useSearch } from "@/hooks/use-pathname";
import {
	DashboardLayout,
	studentPages,
	teacherPages,
} from "@/layouts/dashboard-layout";
import type { ApiCommand } from "@/lib/api-command";
import { navigate } from "@/lib/client-navigation";
import { clearFieldError, formValues } from "@/lib/forms/form-validation";
import { requestedTeacherSignup } from "@/lib/signup-intent";
import { ClassesSheet } from "../components/classes-sheet";
import { DashboardBreadcrumb } from "../components/dashboard-breadcrumb";
import { SchoolAccessUnavailable } from "../components/school-access-unavailable";

import { useDashboardActions } from "../hooks/use-dashboard-actions";
import { useDashboardQueries } from "../hooks/use-dashboard-queries";
import { getDashboardRoute } from "./dashboard-route";

export function Dashboard({ name, email }: { name: string; email?: string }) {
	const cache = useQueryClient();

	const path = usePathname();

	const route = getDashboardRoute(path);
	const search = useSearch();
	const inviteCode = route.joinClassLink
		? parseClassInviteSearch(search)
		: null;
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
	const [sheet, setSheet] = useState<"/classes" | "/courses" | null>(null);
	const showClasses = sheet === "/classes" || classList;
	const showCourses = sheet === "/courses";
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
		organizationDetails,
		err,
		unauthorized,
		forbidden,
	} = useDashboardQueries(route, { expired, locked, showClasses, showCourses });
	const active = user?.status === "active";
	const schoolDisabled = user?.status === "schoolDisabled";
	const schoolAccessUnavailable =
		schoolDisabled ||
		user?.status === "teacherSuspended" ||
		user?.status === "studentSuspended";
	useErrorToast(
		unauthorized || schoolAccessUnavailable
			? undefined
			: forbidden
				? detail
					? "You don't have access to this class."
					: "You don't have access to this page."
				: err?.message,
	);

	const { openCourseForm, dialogProps: courseDialogProps } = useCourseDialog();

	const { openClassForm, dialogProps: classDialogProps } = useClassDialog(() =>
		setMessage(""),
	);

	const [editClassError, setEditClassError] = useState("");

	const [rosterClassId, setRosterClassId] = useState<string>();

	useEffect(() => {
		if (active && teacher && path === "/archived-classes")
			navigate("/classes/archived", { replace: true });
	}, [active, path, teacher]);

	const changeCoursePublication = useCoursePublication(
		change,
		setMessage,
		catalog.updateFilters,
	);

	if (unauthorized)
		return <LoadingState layout="brand" message="Returning to sign-in…" />;

	if (schoolAccessUnavailable)
		return (
			<SchoolAccessUnavailable
				schoolDisabled={schoolDisabled}
				signOut={signOut}
				signingOut={locked}
			/>
		);

	if (forbidden) {
		return (
			<div className="workspace">
				<DashboardBreadcrumb current="Access Denied" />
				<h1>Access Denied</h1>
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
		(user?.status === "needsOrganization" && teacher) ||
		(user?.status === "needsOnboarding" &&
			email &&
			requestedTeacherSignup(email))
	) {
		return <TeacherSchoolRequest signOut={signOut} />;
	}

	if (user?.status === "platformAdmin")
		return (
			<PlatformDashboard
				path={path}
				name={name}
				email={email}
				signOut={signOut}
				signingOut={locked}
			/>
		);

	const page = (teacher || isManager ? teacherPages : studentPages).find(
		(item) => item.path === path,
	);
	const userManagement = isManager && path === "/organization/users";
	const teacherRequests = isManager && path === "/organization/requests";

	const selectedClass = [
		...(classes.data ?? []),

		...(archivedClasses.data ?? []),
	].find(
		(row) =>
			(teacher || row.status === "approved") &&
			`/classes/${encodeURIComponent(row.id)}` === path,
	);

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
		setSheet(null);
		navigate(event.currentTarget.pathname);
	}

	let heading = page?.label ?? "Page Unavailable";

	if (!active) {
		heading = user
			? teacher
				? "Set Up Your Organization"
				: "Choose Your Organization"
			: "Account";
	} else if (route.joinClassLink) {
		heading = "Class invitation";
	} else if (classList || (teacher && archivePage)) {
		heading = "My Classes";
	} else if (overview || classList) {
		heading = `Welcome, ${user?.displayName || name}`;
	} else if (accountSettings) {
		heading = "Account Settings";
	} else if (isManager && coursesPage) {
		heading = "Course Catalog";
	} else if ((teacher || isManager) && courseDetail) {
		heading = selectedCourse?.title ?? "Course Details";
	} else if (detail) {
		heading = selectedClass?.name ?? "Class Details";
	} else if (teacherRequests) {
		heading = "Requests";
	} else if (userManagement) {
		heading = "User Management";
	} else if (organizationSettings && isManager) {
		heading = "Organization Management";
	}

	const breadcrumbParents = [{ label: "Overview", href: "/dashboard" }];
	let breadcrumbCurrent = heading;
	if (!active || overview) {
		breadcrumbParents.length = 0;
		if (active) breadcrumbCurrent = "Overview";
	} else if ((teacher || isManager) && courseDetail) {
		breadcrumbParents.push({
			label: isManager ? "Course Catalog" : "My Courses",
			href: "/courses",
		});
	} else if (detail) {
		breadcrumbParents.push({ label: "My Classes", href: "/classes" });
		if (teacher && selectedClass?.archived) {
			breadcrumbParents.push({ label: "Archived", href: "/classes/archived" });
		}
	}

	function submitDetails(
		event: FormEvent<HTMLFormElement>,
		command: (body: unknown) => ApiCommand,

		done?: string,
	) {
		const body = formValues(event, setMessage);

		if (body) void change(command(body), done);
	}

	const activeSheet = sheet ?? (!teacher && classList ? "/classes" : null);

	function closeSheet() {
		setSheet(null);
		if (!teacher && classList) navigate("/dashboard");
	}

	function toggleClasses(next: "/classes" | "/courses" = "/classes") {
		if (activeSheet === next) closeSheet();
		else setSheet(next);
	}

	const accountRole = isManager
		? "Organization Moderator"
		: teacher
			? "Teacher"
			: user?.role === "student"
				? "Student"
				: undefined;

	const accountMenu = (
		collapsed: boolean,

		container?: import("react").RefObject<HTMLElement | null>,
		closeContainer?: () => void,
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
			closeContainer={closeContainer}
			busy={locked}
			onSignOut={signOut}
		/>
	);

	return (
		<DashboardLayout
			teacher={teacher}
			organizationManager={isManager}
			path={overview ? "/dashboard" : path}
			activeSheet={activeSheet}
			onToggleClasses={active && !isManager ? toggleClasses : undefined}
			classesPanel={
				active && !isManager && activeSheet ? (
					<ClassesSheet
						key={activeSheet}
						teacher={teacher}
						showCourses={activeSheet === "/courses"}
						toggleClasses={closeSheet}
						courses={courses}
						classes={classes}
						archivedClasses={archivedClasses}
						openWorkspaceLink={openWorkspaceLink}
						openClassForm={openClassForm}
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
						active && (teacher || isManager) && coursesPage
							? "workspace-heading course-catalog-heading"
							: active && (teacher || isManager) && courseDetail
								? "workspace-heading course-detail-heading workspace-detail-title"
								: detail
									? "workspace-heading workspace-detail-title"
									: "workspace-heading"
					}
				>
					<h1
						id="workspace-page-heading"
						title={
							active && (teacher || isManager) && courseDetail
								? selectedCourse?.title
								: undefined
						}
					>
						{heading}
					</h1>
					{active &&
						(teacher || isManager) &&
						courseDetail &&
						selectedCourse?.code && (
							<Badge
								variant="secondary"
								className="course-detail-code"
								title={selectedCourse.code}
							>
								<span className="course-code-value">{selectedCourse.code}</span>
							</Badge>
						)}
				</header>
				{err && (
					<p role="alert">
						<Button type="button" onClick={() => cache.invalidateQueries()}>
							Retry
						</Button>
					</p>
				)}

				{user && !active && (
					<OrganizationSetupPage
						busy={busy}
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
						onSave={(event) => submitDetails(event, updateAccount)}
					/>
				)}
				{active && !isManager && detail && (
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
				{active && userManagement && <OrganizationMembersPage />}
				{active && teacherRequests && <TeacherAccess />}
				{active && isManager && overview && (
					<OrganizationActivity name={user.organization?.name} />
				)}
				{active && organizationSettings && isManager && (
					<OrganizationSettingsPage
						busy={busy}
						organizationDetails={organizationDetails}
						isManager={isManager}
						submitDetails={submitDetails}
					/>
				)}
				{active && teacher && !isManager && (classList || archivePage) && (
					<TeacherClassesPage
						key={archivePage ? "archived" : "active"}
						classes={archivePage ? archivedClasses : classes}
						archived={archivePage}
						onOpen={openWorkspaceLink}
					/>
				)}
				{active && (teacher || isManager) && coursesPage && (
					<Suspense
						fallback={
							<LoadingState
								layout="course-records"
								message="Loading courses..."
							/>
						}
					>
						<CourseCatalogPage
							data={catalog.query.data}
							offset={catalog.offset}
							setPage={catalog.setPage}
							filters={catalog.filters}
							updateFilters={catalog.updateFilters}
							loading={
								catalog.query.isPending ||
								(!catalog.query.data && catalog.query.isFetching)
							}
							pending={catalog.query.isPlaceholderData}
							failure={catalog.query.error}
							onRetry={() => void catalog.query.refetch()}
							organizationName={user.organization?.name}
							canEdit={isManager}
							onAddCourse={isManager ? () => openCourseForm() : undefined}
							onOpen={openWorkspaceLink}
							onCreateClass={isManager ? undefined : openClassForm}
							onEdit={openCourseForm}
							busy={busy}
							onPublicationChange={changeCoursePublication}
						/>
					</Suspense>
				)}
				{active && (teacher || isManager) && courseDetail && (
					<CourseDetailPage
						courses={courses}
						classes={classes}
						selectedCourse={selectedCourse}
						courseOfferings={courseOfferings}
						openClassForm={isManager ? undefined : openClassForm}
						openCourseForm={openCourseForm}
						isManager={isManager}
						busy={busy}
						onPublicationChange={(course) =>
							void changeCoursePublication(course, true)
						}
					/>
				)}
				{active && !teacher && !isManager && (overview || classList) && (
					<StudentClassesPage
						classes={classes}
						archivedClasses={archivedClasses}
						classList={classList}
						onJoin={() => openClassForm()}
						onOpen={openWorkspaceLink}
						toggleClasses={toggleClasses}
					/>
				)}
				{active &&
					route.joinClassLink &&
					(user.role !== "student" || !inviteCode) && (
						<section>
							<p role="alert">
								{user.role !== "student"
									? "Only students can request class access."
									: "Invalid class invite. Ask your teacher for a new link or enter a class code from My Classes."}
							</p>
							<Button
								onClick={() =>
									navigate(
										user.role === "student" ? "/classes" : "/dashboard",
										{ replace: true },
									)
								}
							>
								{user.role === "student" ? "My Classes" : "Back to overview"}
							</Button>
						</section>
					)}
				{active &&
					(!route.joinClassLink || (user.role === "student" && inviteCode)) && (
						<ClassDialog
							key={inviteCode ? `invite:${inviteCode}` : "manual"}
							initialCode={inviteCode ?? undefined}
							onClose={
								route.joinClassLink
									? () => navigate("/classes", { replace: true })
									: undefined
							}
							{...classDialogProps}
							teacher={teacher}
							change={change}
							busy={busy}
						/>
					)}
				{active && isManager && (
					<CourseDialog {...courseDialogProps} change={change} busy={busy} />
				)}
				{active && studentsPage && teacher && !isManager && (
					<StudentsPage classes={classes} />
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
					!route.joinClassLink &&
					!overview &&
					!detail &&
					!((teacher || isManager) && courseDetail) &&
					!accountSettings &&
					!userManagement &&
					!teacherRequests &&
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
