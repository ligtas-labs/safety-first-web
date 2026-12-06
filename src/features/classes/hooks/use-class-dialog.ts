import { useRef, useState } from "react";
import type { Course } from "@/features/courses/types/courses-types";

export function useClassDialog(clearNotice: () => void) {
	const classDialog = useRef<HTMLDialogElement>(null);
	const [createClassError, setCreateClassError] = useState("");
	const [classFormCourse, setClassFormCourse] = useState<Course>();

	function openClassForm(course?: Course) {
		clearNotice();

		setCreateClassError("");

		setClassFormCourse(course);

		classDialog.current?.showModal();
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
