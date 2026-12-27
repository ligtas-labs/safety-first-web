import type { FormEvent, RefObject } from "react";
import type { ResponsiveDialogHandle } from "@/components/shared/responsive-dialog";
import type { SaveChange } from "@/lib/api-command";
import {
	clearFieldError,
	formValues,
	showFieldError,
} from "@/lib/forms/form-validation";
import { saveCourse } from "../api/courses-api";
import type { Course } from "../types/courses-types";

export function useCourseForm({
	courseDialog,
	editingCourse,
	setCourseError,
	change,
}: {
	courseDialog: RefObject<ResponsiveDialogHandle | null>;
	editingCourse?: Course;
	setCourseError: (message: string) => void;
	change: SaveChange;
}) {
	async function submit(event: FormEvent<HTMLFormElement>) {
		const form = event.currentTarget;

		const body = formValues(event, setCourseError);

		if (!body) return;

		const { title, code } = body;

		const saved = await change(
			saveCourse({ title, code }, editingCourse?.id),

			editingCourse ? "Course saved." : "Course created.",

			(message, status) => {
				const courseCode = form.elements.namedItem("code");

				if (status === 409 && courseCode instanceof HTMLInputElement) {
					showFieldError(
						courseCode,

						"A course in your organization already uses this code.",
					);

					courseCode.focus();
				} else setCourseError(message);
			},
		);

		if (saved) {
			form.reset();

			courseDialog.current?.close();
		}
	}
	return {
		submit,
		clearError: (event: FormEvent<HTMLFormElement>) => {
			clearFieldError(event);
			setCourseError("");
		},
	};
}
