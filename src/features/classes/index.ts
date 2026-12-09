import { lazy } from "react";

export { ClassDialog } from "./forms/class-dialog";
export { useClassDialog } from "./hooks/use-class-dialog";
export { ArchivedClassesPage } from "./pages/archived-classes-page";
export const ClassDetailPage = lazy(() =>
	import("./pages/class-detail-page").then((module) => ({
		default: module.ClassDetailPage,
	})),
);

export { ClassCard } from "./components/class-card";
export { useArchivedClasses } from "./hooks/use-archived-classes";
export { useClasses } from "./hooks/use-classes";
export { StudentClassesPage } from "./pages/student-classes-page";
export type { ClassRow } from "./types/classes-types";
export { formatClassDates } from "./utils/class-dates";
