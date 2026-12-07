import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import type { Account } from "@/features/account/types/account-types";
import type { ClassRow } from "@/features/classes/types/classes-types";
import { useCourseCatalog } from "@/features/courses/hooks/use-course-catalog";
import type { Course } from "@/features/courses/types/courses-types";
import type {
	Directory,
	Org,
} from "@/features/organizations/types/organizations-types";
import { ApiError, api, auth } from "@/lib/auth-client";
import type { getDashboardRoute } from "../routes/dashboard-route";

export function useDashboardQueries(
	route: ReturnType<typeof getDashboardRoute>,
	{
		expired,
		locked,
		showClasses,
	}: { expired: boolean; locked: boolean; showClasses: boolean },
) {
	const cache = useQueryClient();
	const {
		overview,
		detail,
		archivePage,
		courseDetail,
		coursesPage,
		studentsPage,
		organizationSettings,
	} = route;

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
		select: (rows) => rows.filter((row) => row.status !== "revoked"),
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
		queryKey: ["courses", { includeUnpublished: isManager }],
		queryFn: () =>
			api<Course[]>(isManager ? "courses?includeUnpublished=true" : "courses"),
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

	return {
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
	};
}
