import "./teacher-courses-dialog.css";
import type { UseQueryResult } from "@tanstack/react-query";
import { useEffect, useId, useRef, useState } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { LoadError, LoadingState } from "@/components/shared/loading";
import { Badge, Button, Input } from "@/components/ui";
import type { Member } from "../hooks/use-organization-admin";
import {
	type TeacherCourseOption,
	useBulkCourseAssignment,
	useCourseTeachers,
	useTeacherCourses,
} from "../hooks/use-teacher-courses";

function AssignmentPicker({
	courses,
	busy,
	onSave,
	onCancel,
	itemLabel,
	requireSelection,
	removalOnly,
}: {
	courses: TeacherCourseOption[];
	busy: boolean;
	onSave: (ids: string[]) => void;
	onCancel: () => void;
	itemLabel: "Courses" | "Teachers";
	requireSelection?: boolean;
	removalOnly?: boolean;
}) {
	const [search, setSearch] = useState("");
	const [selected, setSelected] = useState(() =>
		courses.filter((course) => course.assigned).map(({ id }) => id),
	);
	const searchId = useId();
	const maximum = requireSelection ? 100 : 500;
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
				<label htmlFor={searchId}>Search {itemLabel}</label>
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
					aria-label={`${itemLabel} to assign`}
					className="max-h-64 divide-y overflow-y-auto rounded-md border border-border"
				>
					{visible.map((course) => (
						<li key={course.id}>
							<label className="assignment-option min-h-11 cursor-pointer items-center px-3 py-2 hover:bg-muted">
								<input
									type="checkbox"
									className="shrink-0"
									aria-label={`Assign ${course.title}${course.code ? ` (${course.code})` : ""}`}
									checked={selected.includes(course.id)}
									disabled={
										busy ||
										(!selected.includes(course.id) &&
											(selected.length >= maximum ||
												(!course.assigned &&
													(removalOnly || course.unpublished))))
									}
									onChange={() => {
										setSelected((current) =>
											current.includes(course.id)
												? current.filter((id) => id !== course.id)
												: [...current, course.id],
										);
									}}
								/>
								<span className="min-w-0 flex-1">
									<span className="block truncate" title={course.title}>
										{course.title}
									</span>
									{course.code && (
										<small className="block break-all text-muted-foreground">
											{course.code}
										</small>
									)}
								</span>
								{course.unpublished && (
									<Badge variant="outline">Unpublished</Badge>
								)}
							</label>
						</li>
					))}
				</ul>
			) : (
				<EmptyState
					title={
						query
							? `No matching ${itemLabel.toLowerCase()}.`
							: `No eligible ${itemLabel.toLowerCase()} to assign.`
					}
				/>
			)}
			<div className="class-dialog-actions">
				<p role="status" className="mr-auto text-sm text-muted-foreground">
					{selected.length} selected
					{selected.length >= maximum ? " (limit reached)" : ""}
				</p>
				<Button type="button" variant="outline" onClick={onCancel}>
					Cancel
				</Button>
				<Button
					type="submit"
					disabled={
						busy ||
						courses.length === 0 ||
						(requireSelection && selected.length === 0)
					}
				>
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
	const { courses, save } = useTeacherCourses(teacher.id);
	return (
		<AssignmentDialog
			title="Assign Courses"
			description={`Assign courses to ${teacher.displayName}.`}
			itemLabel="Courses"
			options={courses}
			busy={save.isPending}
			onSave={(ids, close) => save.mutate(ids, { onSuccess: close })}
			onClose={onClose}
		/>
	);
}

export function BulkTeacherCoursesDialog({
	teachers,
	onClose,
}: {
	teachers: Member[];
	onClose: () => void;
}) {
	const { courses, save } = useBulkCourseAssignment(
		teachers.map(({ id }) => id),
	);
	return (
		<AssignmentDialog
			title="Assign Courses"
			description={`Add courses for ${teachers.length} selected teachers. Their existing assignments will be kept.`}
			itemLabel="Courses"
			options={courses}
			busy={save.isPending}
			onSave={(ids, close) => save.mutate(ids, { onSuccess: close })}
			onClose={onClose}
			requireSelection
		/>
	);
}

export function CourseTeachersDialog({
	course,
	onClose,
}: {
	course: { id: string; title: string; unpublished?: boolean };
	onClose: () => void;
}) {
	const { teachers, save } = useCourseTeachers(course.id);
	return (
		<AssignmentDialog
			title="Assign Teachers"
			description={
				course.unpublished
					? `Remove teachers from ${course.title}. Publish the course to add teachers.`
					: `Choose the teachers who can teach ${course.title}.`
			}
			removalOnly={course.unpublished}
			itemLabel="Teachers"
			options={teachers}
			busy={save.isPending}
			onSave={(ids, close) => save.mutate(ids, { onSuccess: close })}
			onClose={onClose}
		/>
	);
}

function AssignmentDialog({
	title,
	description,
	itemLabel,
	options,
	busy,
	onSave,
	onClose,
	requireSelection,
	removalOnly,
}: {
	title: string;
	description: string;
	itemLabel: "Teachers" | "Courses";
	options: UseQueryResult<TeacherCourseOption[]>;
	busy: boolean;
	onSave: (ids: string[], close: () => void) => void;
	onClose: () => void;
	requireSelection?: boolean;
	removalOnly?: boolean;
}) {
	const dialog = useRef<HTMLDialogElement>(null);
	const headingId = useId();
	const descriptionId = useId();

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
			aria-labelledby={headingId}
			aria-describedby={descriptionId}
			onClose={onClose}
		>
			<h2 id={headingId}>{title}</h2>
			<p id={descriptionId} className="mb-3 break-words text-muted-foreground">
				{description}
			</p>
			{options.isPending && (
				<LoadingState layout="list" message="Loading assignments..." />
			)}
			{options.isError && (
				<LoadError
					message={options.error.message}
					onRetry={() => void options.refetch()}
				/>
			)}
			{options.data && (
				<AssignmentPicker
					courses={options.data}
					itemLabel={itemLabel}
					busy={busy}
					onCancel={close}
					onSave={(ids) => {
						if (!requireSelection || ids.length) onSave(ids, close);
					}}
					requireSelection={requireSelection}
					removalOnly={removalOnly}
				/>
			)}
			{!options.data && (
				<Button type="button" variant="outline" onClick={close}>
					Close
				</Button>
			)}
		</dialog>
	);
}
