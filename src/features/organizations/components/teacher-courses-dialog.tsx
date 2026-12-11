import { useEffect, useId, useRef, useState } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { LoadError, LoadingState } from "@/components/shared/loading";
import { RowCheckbox } from "@/components/shared/row-selection";
import { Badge, Button, Input } from "@/components/ui";
import type { Member } from "../hooks/use-organization-admin";
import {
	type TeacherCourseOption,
	useTeacherCourses,
} from "../hooks/use-teacher-courses";

function CoursePicker({
	courses,
	busy,
	onSave,
	onCancel,
}: {
	courses: TeacherCourseOption[];
	busy: boolean;
	onSave: (ids: string[]) => void;
	onCancel: () => void;
}) {
	const [search, setSearch] = useState("");
	const [selected, setSelected] = useState(() =>
		courses.filter((course) => course.assigned).map(({ id }) => id),
	);
	const searchId = useId();
	const query = search.trim().toLowerCase();
	const visible = courses.filter(({ title, code }) =>
		`${title} ${code ?? ""}`.toLowerCase().includes(query),
	);

	return (
		<form
			onSubmit={(event) => {
				event.preventDefault();
				onSave(selected);
			}}
		>
			<div className="grid gap-2">
				<label htmlFor={searchId}>Search Courses</label>
				<Input
					id={searchId}
					type="search"
					value={search}
					onChange={(event) => setSearch(event.target.value)}
					showCharacterCount={false}
				/>
			</div>
			{visible.length ? (
				<ul
					aria-label="Courses to assign"
					className="max-h-64 divide-y overflow-y-auto rounded-md border border-border"
				>
					{visible.map((course) => (
						<li
							key={course.id}
							className="flex min-w-0 items-center gap-2 px-2"
						>
							<RowCheckbox
								label={`Assign ${course.title}${course.code ? ` (${course.code})` : ""}`}
								checked={selected.includes(course.id)}
								onChange={() => {
									setSelected((current) =>
										current.includes(course.id)
											? current.filter((id) => id !== course.id)
											: [...current, course.id],
									);
								}}
							/>
							<span className="min-w-0 flex-1 break-words">
								{course.title}
								{course.code && (
									<small className="ml-2 text-muted-foreground">
										{course.code}
									</small>
								)}
							</span>
							{course.unpublished && (
								<Badge variant="outline">Unpublished</Badge>
							)}
						</li>
					))}
				</ul>
			) : (
				<EmptyState
					title={
						query ? "No matching courses." : "No published courses to assign."
					}
				/>
			)}
			<div className="class-dialog-actions">
				<p role="status" className="mr-auto text-sm text-muted-foreground">
					{selected.length} selected
				</p>
				<Button type="button" variant="outline" onClick={onCancel}>
					Cancel
				</Button>
				<Button type="submit" disabled={busy || courses.length === 0}>
					Save Assignments
				</Button>
			</div>
		</form>
	);
}

export function TeacherCoursesDialog({
	teacher,
	onClose,
}: {
	teacher: Member;
	onClose: () => void;
}) {
	const dialog = useRef<HTMLDialogElement>(null);
	const title = useId();
	const { courses, save } = useTeacherCourses(teacher.id);

	useEffect(() => {
		const element = dialog.current;
		if (element && !element.open) element.showModal();
	}, []);

	function close() {
		dialog.current?.close();
		onClose();
	}

	return (
		<dialog
			ref={dialog}
			className="class-dialog creation-dialog"
			aria-labelledby={title}
			onClose={onClose}
		>
			<h2 id={title}>Assign Courses</h2>
			<p className="mb-3 text-muted-foreground">{teacher.displayName}</p>
			{courses.isPending && (
				<LoadingState layout="list" message="Loading course assignments…" />
			)}
			{courses.isError && (
				<LoadError
					message={courses.error.message}
					onRetry={() => void courses.refetch()}
				/>
			)}
			{courses.data && (
				<CoursePicker
					courses={courses.data}
					busy={save.isPending}
					onCancel={close}
					onSave={(ids) => save.mutate(ids, { onSuccess: close })}
				/>
			)}
			{!courses.data && (
				<Button type="button" variant="outline" onClick={close}>
					Close
				</Button>
			)}
		</dialog>
	);
}
