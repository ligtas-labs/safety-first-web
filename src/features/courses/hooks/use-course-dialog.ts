import { useRef, useState } from "react";
import type { ResponsiveDialogHandle } from "@/components/shared/responsive-dialog";
import { clearFieldMessage } from "@/lib/forms/form-validation";
import type { Course } from "../types/courses-types";

export function useCourseDialog() {
	const courseDialog = useRef<ResponsiveDialogHandle>(null);
	const [courseError, setCourseError] = useState("");
	const [editingCourse, setEditingCourse] = useState<Course>();

	function openCourseForm(course?: Course) {
		const dialog = courseDialog.current;

		dialog?.element?.querySelector("form")?.reset();

		dialog?.element?.querySelectorAll("input").forEach(clearFieldMessage);

		setEditingCourse(course);

		setCourseError("");

		dialog?.showModal();
	}

	return {
		openCourseForm,
		dialogProps: { courseDialog, editingCourse, courseError, setCourseError },
	};
}
