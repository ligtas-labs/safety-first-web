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

	const detail = path.startsWith("/classes/");

	const studentsPage = path === "/students";

	const coursesPage = path === "/courses";

	const archivePage = path === "/archived-classes";

	const courseDetail = path.startsWith("/courses/");

	return {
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
