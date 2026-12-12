import type { OffsetPage } from "@/components/shared/offset-page";
import { apiCommand } from "@/lib/api-command";
import { api } from "@/lib/auth-client";
import type { Course } from "../types/courses-types";

export function getCourses(isManager: boolean) {
	return api<Course[]>(
		isManager ? "courses?includeUnpublished=true" : "courses",
	);
}

type CatalogItem = Course & { activeClassCount: number };
type CatalogPage = OffsetPage<CatalogItem>;

export function getCourseCatalog(params: string) {
	return api<CatalogPage>(`courses/catalog?${params}`);
}

const courseQueries = [
	"courses",
	"courseCatalog",
	"classes",
	"archivedClasses",
];

export const saveCourse = (
	body: { title: unknown; code: unknown },
	id?: string,
) =>
	apiCommand(
		id ? `courses/${id}` : "courses",
		courseQueries,
		id ? "PATCH" : "POST",
		body,
	);

export const setCoursePublication = (
	id: string,
	action: "publish" | "unpublish",
) => apiCommand(`courses/${encodeURIComponent(id)}/${action}`, courseQueries);
