import type { RefObject } from "react";
import { Button, Input } from "@/components/ui";
import type { SaveChange } from "@/lib/api-command";
import { useCourseForm } from "../hooks/use-course-form";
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
	change: SaveChange;
	busy: boolean;
}) {
	const { submit, clearError } = useCourseForm({
		courseDialog,
		editingCourse,
		setCourseError,
		change,
	});
	return (
		<dialog
			ref={courseDialog}
			aria-labelledby="create-course-title"
			className={
				editingCourse ? "class-dialog" : "class-dialog creation-dialog"
			}
		>
			<h2 id="create-course-title">
				{editingCourse ? "Edit Course" : "Create Course"}
			</h2>
			<form
				key={editingCourse?.id ?? "new"}
				noValidate
				onInput={clearError}
				onSubmit={submit}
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
