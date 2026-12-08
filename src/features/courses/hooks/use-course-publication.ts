import type { SaveChange } from "@/lib/api-command";
import { navigate } from "@/lib/client-navigation";
import { setCoursePublication } from "../api/courses-api";
import type { Course } from "../types/courses-types";
import type { useCourseCatalog } from "./use-course-catalog";

export function useCoursePublication(
	change: SaveChange,
	setMessage: (message: string) => void,
	updateFilters: ReturnType<typeof useCourseCatalog>["updateFilters"],
) {
	return async function changeCoursePublication(
		course: Course,
		returnToCatalog = false,
	) {
		const action = course.unpublished ? "publish" : "unpublish";
		const saved = await change(
			setCoursePublication(course.id, action),
			course.unpublished ? "Course published." : "Course unpublished.",
			(message, status) =>
				setMessage(
					status === 409 && action === "unpublish"
						? "Archive the active class offerings before unpublishing this course."
						: message,
				),
		);
		if (saved && returnToCatalog) {
			updateFilters({
				unpublished: !course.unpublished,
				activity: "all",
			});
			navigate("/courses");
		}
	};
}
