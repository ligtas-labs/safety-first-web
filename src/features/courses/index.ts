import { lazy } from "react";
import "./course-catalog.css";

export { CourseDialog } from "./forms/course-dialog";
export { useCourseCatalog } from "./hooks/use-course-catalog";
export { useCourseDialog } from "./hooks/use-course-dialog";
export const CourseCatalogPage = lazy(() =>
	import("./pages/course-catalog-page").then((module) => ({
		default: module.CourseCatalogPage,
	})),
);

export { useCoursePublication } from "./hooks/use-course-publication";
export { useCourses } from "./hooks/use-courses";
export { CourseDetailPage } from "./pages/course-detail-page";
export type { Course } from "./types/courses-types";
