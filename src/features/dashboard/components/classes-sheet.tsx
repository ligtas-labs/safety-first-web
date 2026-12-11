import type { UseQueryResult } from "@tanstack/react-query";
import { Archive, Plus, X } from "lucide-react";
import { type MouseEvent, useState } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { ListFilters } from "@/components/shared/list-filters";
import { LoadError, LoadingState } from "@/components/shared/loading";
import { Badge, Button } from "@/components/ui";
import type { ClassRow } from "@/features/classes";
import { formatClassDates } from "@/features/classes";
import type { Course } from "@/features/courses";
import { navigate } from "@/lib/client-navigation";

export function ClassesSheet({
	teacher,
	showCourses,
	toggleClasses,
	courses,
	classes,
	archivedClasses,
	openWorkspaceLink,
	openClassForm,
	openCourseForm,
}: {
	teacher: boolean;
	showCourses?: boolean;
	toggleClasses: () => void;
	courses: UseQueryResult<Course[]>;
	classes: UseQueryResult<ClassRow[]>;
	archivedClasses: UseQueryResult<ClassRow[]>;
	openWorkspaceLink: (event: MouseEvent<HTMLAnchorElement>) => void;
	openClassForm: (course?: Course) => void;
	openCourseForm?: (course?: Course) => void;
}) {
	const [filters, setFilters] = useState<Record<string, string>>({});
	const term = filters.search?.toLowerCase() ?? "";
	const matchesClass = (row: ClassRow) =>
		`${row.name} ${row.courseCode ?? ""} ${row.teacherName ?? ""}`
			.toLowerCase()
			.includes(term);
	const matchingCourses = courses.data?.filter(
		(course) =>
			!course.unpublished &&
			`${course.title} ${course.code ?? ""}`.toLowerCase().includes(term),
	);
	const currentClasses = classes.data?.filter(
		(row) => filters.status !== "archived" && matchesClass(row),
	);
	const archived = archivedClasses.data?.filter(
		(row) => filters.status !== "current" && matchesClass(row),
	);
	return (
		<aside
			id="classes-sheet"
			className="classes-sheet"
			aria-labelledby="classes-sheet-heading"
		>
			<div className="classes-sheet-content">
				<header className="class-section-heading">
					<h2 id="classes-sheet-heading">
						{showCourses ? "My Courses" : "My Classes"}
					</h2>
					<Button
						variant="outline"
						size="icon"
						aria-label={showCourses ? "Close courses" : "Close classes"}
						onClick={toggleClasses}
					>
						<X aria-hidden="true" />
					</Button>
				</header>
				<div className="classes-sheet-scroll">
					<ListFilters
						label={showCourses ? "Search courses" : "Search classes"}
						filters={filters}
						options={
							showCourses
								? undefined
								: [
										{
											name: "status",
											label: "Status",
											values: ["current", "archived"],
										},
									]
						}
						onChange={(name, value) =>
							setFilters((current) => ({ ...current, [name]: value }))
						}
					/>
					{showCourses ? (
						<>
							<Button
								variant="link"
								className="course-text-action"
								onClick={() => {
									toggleClasses();
									navigate("/courses");
								}}
							>
								View all courses
							</Button>

							{courses.isPending && (
								<LoadingState layout="list" message="Loading courses…" />
							)}
							{courses.isError && (
								<LoadError
									message="Courses could not be loaded."
									onRetry={() => {
										void courses.refetch();
									}}
								/>
							)}
							{matchingCourses?.length === 0 && (
								<EmptyState title="No matching courses." />
							)}
							<ul className="classes-sheet-list courses-sheet-list">
								{matchingCourses?.map((course) => (
									<li key={course.id}>
										<a
											href={`/courses/${encodeURIComponent(course.id)}`}
											onClick={openWorkspaceLink}
											aria-label={
												course.code
													? `${course.title} ${course.code}`
													: course.title
											}
											title={
												course.code
													? `${course.title} (${course.code})`
													: course.title
											}
										>
											<span className="course-sidebar-title">
												{course.title}
											</span>
											{course.code && (
												<span className="course-sidebar-code">
													{course.code}
												</span>
											)}
										</a>
									</li>
								))}
							</ul>
						</>
					) : (
						<>
							{teacher ? (
								<Button
									variant="link"
									className="course-text-action"
									onClick={() => {
										toggleClasses();
										navigate(
											filters.status === "archived"
												? "/classes/archived"
												: "/classes",
										);
									}}
								>
									View all classes
								</Button>
							) : (
								<Button onClick={() => openClassForm()}>
									Enter class code
								</Button>
							)}
							{classes.isPending && (
								<LoadingState layout="list" message="Loading classes…" />
							)}
							{currentClasses?.length === 0 &&
								filters.status !== "archived" && (
									<EmptyState title="No matching current classes." />
								)}
							{Boolean(currentClasses?.length) && (
								<ul className="classes-sheet-list">
									{currentClasses?.map((classroom) => (
										<li key={classroom.id}>
											{teacher || classroom.status === "approved" ? (
												<a
													href={`/classes/${encodeURIComponent(classroom.id)}`}
													onClick={openWorkspaceLink}
												>
													{classroom.name}
													{!teacher && classroom.teacherName && (
														<p>Instructor: {classroom.teacherName}</p>
													)}
													{(classroom.courseCode || classroom.stubCode) && (
														<p>
															{[
																classroom.courseCode,

																classroom.stubCode &&
																	`Stub ${classroom.stubCode}`,
															]

																.filter(Boolean)

																.join(" · ")}
														</p>
													)}
													<p>{formatClassDates(classroom)}</p>
												</a>
											) : (
												<div className="flex flex-wrap items-center justify-between gap-2 px-2 py-3">
													<span className="break-all">{classroom.name}</span>
													<Badge variant="secondary">
														{classroom.status === "pending"
															? "Pending approval"
															: "Denied"}
													</Badge>
												</div>
											)}
										</li>
									))}
								</ul>
							)}
							{filters.status !== "current" && archivedClasses.isPending && (
								<LoadingState
									layout="list"
									message="Loading archived classes..."
								/>
							)}
							{filters.status !== "current" && archivedClasses.isError && (
								<LoadError
									message={archivedClasses.error.message}
									onRetry={() => void archivedClasses.refetch()}
								/>
							)}
							{filters.status === "archived" && archived?.length === 0 && (
								<EmptyState title="No matching archived classes." />
							)}
							{Boolean(archived?.length) && (
								<>
									<h3 className="classes-sheet-archive-heading">
										<Archive size={17} aria-hidden="true" /> Archived Classes
									</h3>
									<ul className="classes-sheet-list">
										{archived?.map((classroom) => (
											<li key={classroom.id}>
												<a
													className="archived-class-link"
													href={`/classes/${encodeURIComponent(classroom.id)}`}
													onClick={openWorkspaceLink}
												>
													{classroom.name}
													<p>{formatClassDates(classroom)} · Read-only</p>
												</a>
											</li>
										))}
									</ul>
								</>
							)}
						</>
					)}
				</div>
				{showCourses && openCourseForm && (
					<footer className="classes-sheet-footer">
						<Button
							variant="link"
							className="course-text-action"
							onClick={() => openCourseForm()}
						>
							<Plus size={16} aria-hidden="true" /> Add course
						</Button>
					</footer>
				)}
			</div>
		</aside>
	);
}
