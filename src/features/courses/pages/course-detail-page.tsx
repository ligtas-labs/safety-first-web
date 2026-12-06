import type { UseQueryResult } from "@tanstack/react-query";
import { Pencil, Plus } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { LoadError, LoadingState } from "@/components/shared/loading";
import { Button } from "@/components/ui";
import { ClassCard } from "@/features/classes/components/class-card";
import type { ClassRow } from "@/features/classes/types/classes-types";
import { CoursePublicationAction } from "../components/course-publication-action";
import type { Course } from "../types/courses-types";

export function CourseDetailPage({
	courses,
	classes,
	selectedCourse,
	courseOfferings,
	openClassForm,
	openCourseForm,
	isManager,
	busy,
	onPublicationChange,
}: {
	courses: UseQueryResult<Course[]>;
	classes: UseQueryResult<ClassRow[]>;
	selectedCourse?: Course;
	courseOfferings?: ClassRow[];
	openClassForm: (course?: Course) => void;
	openCourseForm: (course?: Course) => void;
	isManager: boolean;
	busy: boolean;
	onPublicationChange: (course: Course) => void;
}) {
	return (
		<section
			className="teacher-courses"
			aria-labelledby="workspace-page-heading"
		>
			{courses.isPending && (
				<LoadingState layout="detail" message="Loading course…" />
			)}
			{courses.isError && (
				<LoadError
					message="Course could not be loaded."
					onRetry={() => {
						void courses.refetch();
					}}
				/>
			)}
			{courses.isSuccess && !selectedCourse && (
				<p>This course is unavailable.</p>
			)}
			{selectedCourse && (
				<div className="course-detail-workspace">
					<section
						className="course-offerings"
						aria-labelledby="course-offerings-heading"
					>
						<h2 id="course-offerings-heading">Class offerings</h2>
						{classes.isPending && (
							<LoadingState
								layout="cards"
								message="Loading class offerings..."
							/>
						)}
						{courseOfferings?.length === 0 && (
							<EmptyState
								title="No active classes for this course yet."
								description={
									selectedCourse.unpublished
										? undefined
										: "Create a class to schedule the next offering."
								}
							/>
						)}
						{Boolean(courseOfferings?.length) && (
							<div className="class-tile-grid">
								{courseOfferings?.map((classroom) => (
									<ClassCard
										key={classroom.id}
										classroom={classroom}
										preview
										teacher
									/>
								))}
							</div>
						)}
					</section>
					<aside
						className="course-actions-card"
						aria-labelledby="course-actions-heading"
					>
						<h2 id="course-actions-heading">Course actions</h2>
						{selectedCourse.unpublished ? (
							<p>This course is unpublished.</p>
						) : (
							<Button onClick={() => openClassForm(selectedCourse)}>
								<Plus size={16} aria-hidden="true" /> Create class for this
								course
							</Button>
						)}
						{isManager && (
							<>
								{!selectedCourse.unpublished && (
									<Button
										variant="outline"
										onClick={() => openCourseForm(selectedCourse)}
									>
										<Pencil size={15} aria-hidden="true" /> Edit course
									</Button>
								)}
								<CoursePublicationAction
									course={selectedCourse}
									busy={busy}
									onChange={onPublicationChange}
								/>
							</>
						)}
					</aside>
				</div>
			)}
		</section>
	);
}
