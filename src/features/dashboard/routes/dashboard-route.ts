export function getDashboardRoute(path: string) {
	const accountSettings = path === "/account/settings";

	const organizationSettings = path === "/organization/settings";

	const classList = path === "/classes";

	const overview = [
		"/dashboard",
		"/",
		"/sign-in",
		"/sign-up",
		"/invite",
	].includes(path);

	const archivePage =
		path === "/classes/archived" || path === "/archived-classes";

	const joinClassLink = path === "/classes/join";
	const detail = path.startsWith("/classes/") && !archivePage && !joinClassLink;

	const studentsPage = path === "/students";

	const coursesPage = path === "/courses";

	const courseDetail = path.startsWith("/courses/");

	return {
		joinClassLink,
		accountSettings,
		organizationSettings,
		classList,
		overview,
		detail,
		studentsPage,
		coursesPage,
		archivePage,
		courseDetail,
	};
}
