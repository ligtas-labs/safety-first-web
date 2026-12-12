import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { useAuth } from "@/contexts/auth-context";
import { useAccount } from "@/features/account";
import { useArchivedClasses, useClasses } from "@/features/classes";
import { useCourseCatalog, useCourses } from "@/features/courses";
import {
	useOrganizationDetails,
	useOrganizations,
} from "@/features/organizations";
import { ApiError } from "@/lib/auth-client";
import type { getDashboardRoute } from "../routes/dashboard-route";

export function useDashboardQueries(
	route: ReturnType<typeof getDashboardRoute>,
	{
		expired,
		locked,
		showClasses,
		showCourses,
	}: {
		expired: boolean;
		locked: boolean;
		showClasses: boolean;
		showCourses: boolean;
	},
) {
	const cache = useQueryClient();
	const { expireSession } = useAuth();
	const {
		overview,
		detail,
		archivePage,
		courseDetail,
		coursesPage,
		studentsPage,
		organizationSettings,
	} = route;

	const account = useAccount(!locked);

	const user = account.data;

	const active = user?.status === "active";

	const teacher = user?.role === "teacher";

	const isManager = user?.role === "organization_moderator";

	const organizations = useOrganizations(
		!!user &&
			!active &&
			!teacher &&
			!isManager &&
			user.status !== "platformAdmin" &&
			!locked,
	);

	const classes = useClasses(
		active &&
			!isManager &&
			(detail ||
				showClasses ||
				overview ||
				((studentsPage || courseDetail) && teacher)) &&
			!locked,
	);

	const archivedClasses = useArchivedClasses(
		active && !isManager && !locked && (detail || archivePage || showClasses),
	);

	const courses = useCourses(
		active &&
			(teacher || isManager) &&
			(showCourses || courseDetail) &&
			!locked,
		isManager,
	);

	const catalog = useCourseCatalog(
		active && (teacher || isManager) && coursesPage && !locked,
	);

	const organizationDetails = useOrganizationDetails(
		organizationSettings && isManager && !locked,
	);

	const errors = [
		account.error,

		organizations.isEnabled ? organizations.error : null,

		classes.isEnabled ? classes.error : null,

		organizationDetails.isEnabled ? organizationDetails.error : null,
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

	const unauthorized = expired || !!denied(401);

	const forbidden = !!denied(403);

	useEffect(() => {
		if (!unauthorized) return;

		void cache.cancelQueries();
		cache.clear();
		expireSession();
	}, [cache, expireSession, unauthorized]);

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

	return {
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
	};
}
