import type { RefObject } from "react";
import {
	ResponsiveDialog,
	type ResponsiveDialogHandle,
} from "@/components/shared/responsive-dialog";
import { Button, Input } from "@/components/ui";
import type { Course } from "@/features/courses";
import type { SaveChange } from "@/lib/api-command";
import { fieldLength } from "@/lib/forms/field-lengths";
import { useClassForm } from "../hooks/use-class-form";
import { ClassDateFields } from "./class-date-fields";

export function ClassDialog({
	initialCode,
	onClose,
	classDialog,
	teacher,
	createClassError,
	setCreateClassError,
	classFormCourse,
	setClassFormCourse,
	change,
	busy,
}: {
	initialCode?: string;
	onClose?: () => void;
	classDialog: RefObject<ResponsiveDialogHandle | null>;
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
		<ResponsiveDialog
			defaultOpen={!!initialCode}
			onClose={onClose}
			ref={classDialog}
			aria-labelledby="class-dialog-title"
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
								maxLength={fieldLength.classStub}
								placeholder="749"
							/>
						</div>
						<ClassDateFields prefix="new-class" />
					</>
				) : (
					<div>
						<label htmlFor="new-class-code">Class code</label>
						<Input
							id="new-class-code"
							defaultValue={initialCode}
							name="code"
							required
							maxLength={fieldLength.classCode}
						/>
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
		</ResponsiveDialog>
	);
}
