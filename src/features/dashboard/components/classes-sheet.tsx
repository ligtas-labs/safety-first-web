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
	toggleClasses,
	setClassesOpen,
	courses,
	classes,
	archivedClasses,
	openWorkspaceLink,
	openClassForm,
	openCourseForm,
}: {
	teacher: boolean;
	toggleClasses: () => void;
	setClassesOpen: (open: boolean) => void;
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
						{teacher ? "My Courses" : "My classes"}
					</h2>
					<Button
						variant="outline"
						size="icon"
						aria-label={teacher ? "Close courses" : "Close classes"}
						onClick={toggleClasses}
					>
						<X aria-hidden="true" />
					</Button>
				</header>
				<div className="classes-sheet-scroll">
					<ListFilters
						label={teacher ? "Search courses" : "Search classes"}
						filters={filters}
						options={
							teacher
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
					{teacher ? (
						<>
							<Button
								variant="link"
								className="course-text-action"
								onClick={() => {
									setClassesOpen(false);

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
							<Button onClick={() => openClassForm()}>Enter class code</Button>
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
											{classroom.status === "approved" ? (
												<a
													href={`/classes/${encodeURIComponent(classroom.id)}`}
													onClick={(event) => {
														if (
															event.metaKey ||
															event.ctrlKey ||
															event.shiftKey ||
															event.altKey
														)
															return;

														event.preventDefault();

														navigate(event.currentTarget.pathname);
													}}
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
							{Boolean(archived?.length) && (
								<>
									<h3 className="classes-sheet-archive-heading">
										<Archive size={17} aria-hidden="true" /> Archived classes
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
				{teacher && openCourseForm && (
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
