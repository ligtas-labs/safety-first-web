import { useRef, useState } from "react";
import type { ResponsiveDialogHandle } from "@/components/shared/responsive-dialog";
import type { Course } from "@/features/courses";
import { clearFieldMessage } from "@/lib/forms/form-validation";

export function useClassDialog(clearNotice: () => void) {
	const classDialog = useRef<ResponsiveDialogHandle>(null);
	const [createClassError, setCreateClassError] = useState("");
	const [classFormCourse, setClassFormCourse] = useState<Course>();

	function openClassForm(course?: Course) {
		const dialog = classDialog.current;
		const form = dialog?.element?.querySelector("form");
		form?.reset();
		form?.querySelectorAll("input").forEach(clearFieldMessage);

		clearNotice();

		setCreateClassError("");

		setClassFormCourse(course);

		dialog?.showModal();
	}

	return {
		openClassForm,
		dialogProps: {
			classDialog,
			createClassError,
			setCreateClassError,
			classFormCourse,
			setClassFormCourse,
		},
	};
}
