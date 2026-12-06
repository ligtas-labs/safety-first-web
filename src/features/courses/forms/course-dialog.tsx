import type { RefObject } from "react";
import { Button, Input } from "@/components/ui";
import type { SaveDashboardChange } from "@/features/dashboard/types/dashboard-types";
import {
	clearFieldError,
	formValues,
	showFieldError,
} from "@/lib/forms/form-validation";
import type { Course } from "../types/courses-types";

export function CourseDialog({
	courseDialog,
	editingCourse,
	courseError,
	setCourseError,
	change,
	busy,
}: {
	courseDialog: RefObject<HTMLDialogElement | null>;
	editingCourse?: Course;
	courseError: string;
	setCourseError: (message: string) => void;
	change: SaveDashboardChange;
	busy: boolean;
}) {
	return (
		<dialog
			ref={courseDialog}
			aria-labelledby="create-course-title"
			className="class-dialog"
		>
			<h2 id="create-course-title">
				{editingCourse ? "Edit course" : "Create course"}
			</h2>
			<form
				key={editingCourse?.id ?? "new"}
				noValidate
				onInput={(event) => {
					clearFieldError(event);

					setCourseError("");
				}}
				onSubmit={async (event) => {
					const form = event.currentTarget;

					const body = formValues(event, setCourseError);

					if (!body) return;

					const { title, code } = body;

					const saved = await change(
						editingCourse ? `courses/${editingCourse.id}` : "courses",

						{ title, code },

						editingCourse ? "PATCH" : "POST",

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
				}}
			>
				<div>
					<label htmlFor="new-course-title">Course title</label>
					<Input
						id="new-course-title"
						name="title"
						defaultValue={editingCourse?.title}
						maxLength={160}
						required
					/>
				</div>
				<div>
					<label htmlFor="new-course-code">Course code (optional)</label>
					<Input
						id="new-course-code"
						name="code"
						defaultValue={editingCourse?.code ?? ""}
						maxLength={40}
						placeholder="ENGG 1030"
					/>
				</div>
				{courseError && (
					<p className="class-form-error" role="alert">
						{courseError}
					</p>
				)}
				<div className="class-dialog-actions">
					<Button
						type="button"
						variant="outline"
						onClick={() => courseDialog.current?.close()}
					>
						Cancel
					</Button>
					<Button type="submit" disabled={busy}>
						{editingCourse ? "Save course" : "Create course"}
					</Button>
				</div>
			</form>
		</dialog>
	);
}
