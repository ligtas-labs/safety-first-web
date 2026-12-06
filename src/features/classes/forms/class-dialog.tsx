import type { RefObject } from "react";
import { Button, Input } from "@/components/ui";
import type { Course } from "@/features/courses/types/courses-types";
import type { SaveDashboardChange } from "@/features/dashboard/types/dashboard-types";
import {
	clearFieldError,
	formValues,
	showFieldError,
} from "@/lib/forms/form-validation";
import { ClassDateFields, classDateRange } from "./class-date-fields";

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
	change: SaveDashboardChange;
	busy: boolean;
}) {
	return (
		<dialog
			ref={classDialog}
			aria-labelledby="class-dialog-title"
			className="class-dialog"
		>
			<h2 id="class-dialog-title">
				{teacher ? "Create class" : "Request class access"}
			</h2>
			<form
				id={teacher ? undefined : "class-enrollment-form"}
				noValidate
				onInput={(event) => {
					clearFieldError(event);

					setCreateClassError("");
				}}
				onSubmit={async (event) => {
					const form = event.currentTarget;

					const body = formValues(event, setCreateClassError);

					if (!body) return;

					const course = classFormCourse;

					if (teacher && !course) {
						setCreateClassError("Open a course card to create a class.");

						return;
					}

					const saved = await change(
						teacher ? "classes" : "classes/join",

						teacher
							? {
									name: course?.title,

									courseId: course?.id,

									stubCode: body.stubCode,

									...classDateRange(body.startsOn, body.endsOn),
								}
							: body,

						"POST",

						undefined,

						(message, status) => {
							const code = form.elements.namedItem("code");

							if (
								!teacher &&
								status === 400 &&
								code instanceof HTMLInputElement
							) {
								showFieldError(
									code,

									"Enter a valid join code for an active class in your organization.",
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
				}}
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
