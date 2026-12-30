import type { FormEvent, RefObject } from "react";
import type { ResponsiveDialogHandle } from "@/components/shared/responsive-dialog";
import type { Course } from "@/features/courses";
import type { SaveChange } from "@/lib/api-command";
import {
	clearFieldError,
	formValues,
	showFieldError,
} from "@/lib/forms/form-validation";
import { createClass, joinClass } from "../api/classes-api";
import { classDateRange } from "../forms/class-date-fields";
import { showDuplicateStub } from "../utils/stub-code-error";

export function useClassForm({
	classDialog,
	teacher,
	setCreateClassError,
	classFormCourse,
	setClassFormCourse,
	change,
}: {
	classDialog: RefObject<ResponsiveDialogHandle | null>;
	teacher: boolean;
	setCreateClassError: (message: string) => void;
	classFormCourse?: Course;
	setClassFormCourse: (course: Course | undefined) => void;
	change: SaveChange;
}) {
	async function submit(event: FormEvent<HTMLFormElement>) {
		const form = event.currentTarget;

		const body = formValues(event, setCreateClassError);

		if (!body) return;

		const course = classFormCourse;

		if (teacher && !course) {
			setCreateClassError("Open a course card to create a class.");

			return;
		}

		const saved = await change(
			teacher
				? createClass({
						courseId: course?.id,

						stubCode: body.stubCode,

						...classDateRange(body.startsOn, body.endsOn),
					})
				: joinClass(body),

			undefined,

			(message, status) => {
				if (teacher && status === 409) {
					showDuplicateStub(form);
					return;
				}
				const code = form.elements.namedItem("code");

				if (!teacher && status === 400 && code instanceof HTMLInputElement) {
					showFieldError(
						code,

						"Enter a valid join code for an active class in your organization. Ask your teacher for a new link if the code expired or was replaced.",
					);

					code.focus();
				} else setCreateClassError(message);
			},
		);

		if (saved) {
			form.reset();

			setClassFormCourse(undefined);

			classDialog.current?.close();
		}
	}
	return {
		submit,
		clearError: (event: FormEvent<HTMLFormElement>) => {
			clearFieldError(event);
			setCreateClassError("");
		},
	};
}
