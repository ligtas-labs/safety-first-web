import type { RefObject } from "react";
import { Button, Input } from "@/components/ui";
import type { Course } from "@/features/courses";
import type { SaveChange } from "@/lib/api-command";
import { useClassForm } from "../hooks/use-class-form";
import { ClassDateFields } from "./class-date-fields";

export function ClassDialog({
	classDialog,
	teacher,
	createClassError,
	setCreateClassError,
	classFormCourse,
	setClassFormCourse,
	change,
	busy,
}: {
	classDialog: RefObject<HTMLDialogElement | null>;
	teacher: boolean;
	createClassError: string;
	setCreateClassError: (message: string) => void;
	classFormCourse?: Course;
	setClassFormCourse: (course: Course | undefined) => void;
	change: SaveChange;
	busy: boolean;
}) {
	const { submit, clearError } = useClassForm({
		classDialog,
		teacher,
		setCreateClassError,
		classFormCourse,
		setClassFormCourse,
		change,
	});
	return (
		<dialog
			ref={classDialog}
			aria-labelledby="class-dialog-title"
			className="class-dialog creation-dialog"
		>
			<h2 id="class-dialog-title">
				{teacher ? "Create Class" : "Request Class Access"}
			</h2>
			<form
				id={teacher ? undefined : "class-enrollment-form"}
				noValidate
				onInput={clearError}
				onSubmit={submit}
			>
				{teacher ? (
					<>
						<p>{classFormCourse?.title}</p>
						<div>
							<label htmlFor="class-stub">Section / stub code (optional)</label>
							<Input
								id="class-stub"
								name="stubCode"
								maxLength={40}
								placeholder="749"
							/>
						</div>
						<ClassDateFields prefix="new-class" />
					</>
				) : (
					<div>
						<label htmlFor="new-class-code">Class code</label>
						<Input id="new-class-code" name="code" required maxLength={64} />
					</div>
				)}
				{createClassError && (
					<p className="class-form-error" role="alert">
						{createClassError}
					</p>
				)}
				<div className="class-dialog-actions">
					<Button
						variant="outline"
						type="button"
						onClick={() => classDialog.current?.close()}
					>
						Cancel
					</Button>
					<Button type="submit" disabled={busy}>
						{teacher ? "Create class" : "Request access"}
					</Button>
				</div>
			</form>
		</dialog>
	);
}
