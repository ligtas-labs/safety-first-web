import { lazy } from "react";

export { ClassDialog } from "./forms/class-dialog";
export { useClassDialog } from "./hooks/use-class-dialog";
export { ArchivedClassesPage } from "./pages/archived-classes-page";
export const ClassDetailPage = lazy(() =>
	import("./pages/class-detail-page").then((module) => ({
		default: module.ClassDetailPage,
	})),
);
export { StudentClassesPage } from "./pages/student-classes-page";
export type { ClassRow } from "./types/classes-types";
export { formatClassDates } from "./utils/class-dates";
