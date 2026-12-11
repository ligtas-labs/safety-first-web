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
import { Badge, Button } from "@/components/ui";
import {
	AccountMenu,
	AccountSettingsPage,
	updateAccount,
} from "@/features/account";
import {
	ArchivedClassesPage,
	ClassDetailPage,
	ClassDialog,
	StudentClassesPage,
	useClassDialog,
} from "@/features/classes";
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
import { acceptInvitation } from "@/features/organizations/api/organizations-api";
import { OrganizationActivity } from "@/features/organizations/components/organization-activity";
import { TeacherAccess } from "@/features/organizations/components/teacher-access";
import { OrganizationMembersPage } from "@/features/organizations/pages/organization-members-page";
import { PlatformDashboard } from "@/features/organizations/pages/platform-dashboard";
import { TeacherSchoolRequest } from "@/features/organizations/pages/teacher-school-request";
import { usePathname } from "@/hooks/use-pathname";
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

import { useDashboardActions } from "../hooks/use-dashboard-actions";
import { useDashboardQueries } from "../hooks/use-dashboard-queries";
import { getDashboardRoute } from "./dashboard-route";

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

	const [invite, setInvite] = useState(() =>
		location.pathname === "/invite"
			? new URLSearchParams(location.hash.slice(1)).get("token")
			: null,
	);

	useEffect(() => {
		if (!active || !teacher || !classList || err) return;

		history.replaceState(history.state, "", "/courses");

		window.dispatchEvent(new PopStateEvent("popstate"));
	}, [active, classList, err, teacher]);

	const changeCoursePublication = useCoursePublication(
		change,
		setMessage,
		catalog.updateFilters,
	);

	if (unauthorized)
		return <LoadingState layout="brand" message="Returning to sign-in…" />;

	if (forbidden) {
		return (
			<div className="workspace">
				<DashboardBreadcrumb current="Access Denied" />
				<h1>Access Denied</h1>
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

	if (invite && user && user.status !== "platformAdmin") {
		return (
			<main className="workspace">
				<h1>School Invitation</h1>
				<p>Use the verified email address that received the invitation.</p>
				{message && <p role="status">{message}</p>}
				<Button
					disabled={busy}
					onClick={async () => {
						if (
							await change(acceptInvitation(invite), "Invitation accepted.")
						) {
							setInvite(null);
							navigate("/courses");
						}
					}}
				>
					Accept invitation
				</Button>
				<Button onClick={signOut}>Sign out</Button>
			</main>
		);
	}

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
				accountSettings={accountSettings}
				invitations={path === "/invitations"}
				name={name}
				email={email}
				signOut={signOut}
				signingOut={locked}
			/>
		);

	if (
		user?.status === "schoolDisabled" ||
		user?.status === "teacherSuspended" ||
		user?.status === "studentSuspended"
	) {
		return (
			<main className="workspace">
				<h1>School Access Suspended</h1>
				<p>Contact your organization manager for help.</p>
				<Button onClick={signOut}>Sign out</Button>
			</main>
		);
	}

	const page = (teacher ? teacherPages : studentPages).find(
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

		navigate(event.currentTarget.pathname);
	}

	let heading = page?.label ?? "Page Unavailable";

	if (!active) {
		heading = user
			? teacher
				? "Set Up Your Organization"
				: "Choose Your Organization"
			: "Account";
	} else if (classList && !teacher) {
		heading = "My Classes";
	} else if (overview || classList) {
		heading = `Welcome, ${user?.displayName || name}`;
	} else if (accountSettings) {
		heading = "Account Settings";
	} else if (teacher && courseDetail) {
		heading = selectedCourse?.title ?? "Course Details";
	} else if (detail) {
		heading = selectedClass?.name ?? "Class Details";
	} else if (teacherRequests) {
		heading = "Requests";
	} else if (userManagement) {
		heading = "User Management";
	} else if (organizationSettings && teacher) {
		heading = "Organization Management";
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
				label: "Archived Classes",
				href: "/archived-classes",
			});
		} else {
			breadcrumbParents.push({ label: "My Courses", href: "/courses" });
			if (selectedClass?.courseId) {
				const course = courses.data?.find(
					(item) => item.id === selectedClass.courseId,
				);
				breadcrumbParents.push({
					label: course?.title ?? "Course Details",
					href: `/courses/${encodeURIComponent(selectedClass.courseId)}`,
				});
			}
		}
	} else if (classList && !teacher) {
		breadcrumbCurrent = "My Classes";
	}

	function submitDetails(
		event: FormEvent<HTMLFormElement>,
		command: (body: unknown) => ApiCommand,

		done?: string,
	) {
		const body = formValues(event, setMessage);

		if (body) void change(command(body), done);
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
		? "Organization Manager"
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
			organizationManager={isManager}
			path={overview ? "/dashboard" : path}
			onToggleClasses={active && !isManager ? toggleClasses : undefined}
			classesPanel={
				active && !isManager && showClasses ? (
					<ClassesSheet
						teacher={teacher}
						toggleClasses={toggleClasses}
						setClassesOpen={setClassesOpen}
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
						active && teacher && coursesPage
							? "workspace-heading course-catalog-heading"
							: active && teacher && courseDetail
								? "workspace-heading course-detail-heading workspace-detail-title"
								: detail
									? "workspace-heading workspace-detail-title"
									: "workspace-heading"
					}
				>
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
				{active && teacher && !isManager && archivePage && (
					<ArchivedClassesPage archivedClasses={archivedClasses} />
				)}
				{active && teacher && coursesPage && (
					<Suspense
						fallback={
							<LoadingState layout="table" message="Loading courses..." />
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
							failed={catalog.query.isError}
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
				{active && teacher && courseDetail && (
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
					!overview &&
					!detail &&
					!(teacher && courseDetail) &&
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
