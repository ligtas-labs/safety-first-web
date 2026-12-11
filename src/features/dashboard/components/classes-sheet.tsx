import type { UseQueryResult } from "@tanstack/react-query";
import { Archive, Plus, X } from "lucide-react";
import type { MouseEvent } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { LoadError, LoadingState } from "@/components/shared/loading";
import { Badge, Button } from "@/components/ui";
import { Drawer, DrawerContent } from "@/components/ui/drawer";
import type { ClassRow } from "@/features/classes";
import { formatClassDates } from "@/features/classes";
import type { Course } from "@/features/courses";
import { useMobileCatalog } from "@/hooks/use-mobile-catalog";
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
	const mobile = useMobileCatalog();
	const publishedCourses = courses.data?.filter(
		(course) => !course.unpublished,
	);
	const currentClasses = classes.data;
	const archived = archivedClasses.data;
	const sheet = (
		<aside
			id="classes-sheet"
			className={teacher ? "classes-sheet" : "classes-sheet desktop-only"}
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
							{publishedCourses?.length === 0 && (
								<EmptyState title="No assigned courses." />
							)}
							<ul className="classes-sheet-list courses-sheet-list">
								{publishedCourses?.map((course) => (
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
										navigate("/classes");
									}}
								>
									View all classes
								</Button>
							) : (
								<Button onClick={() => openClassForm()}>
									Enter class code
								</Button>
							)}
							{teacher && (
								<h3 className="classes-sheet-archive-heading">
									Active Classes
								</h3>
							)}
							{classes.isPending && (
								<LoadingState layout="list" message="Loading classes…" />
							)}
							{currentClasses?.length === 0 && (
								<EmptyState title="No active classes." />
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
							{teacher && archivedClasses.isPending && (
								<LoadingState
									layout="list"
									message="Loading archived classes..."
								/>
							)}
							{teacher && archivedClasses.isError && (
								<LoadError
									message={archivedClasses.error.message}
									onRetry={() => void archivedClasses.refetch()}
								/>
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
	if (!teacher || !mobile) return sheet;
	return (
		<Drawer
			open
			onOpenChange={(open) => {
				if (!open) toggleClasses();
			}}
		>
			<DrawerContent
				aria-labelledby="classes-sheet-heading"
				className="class-dialog responsive-drawer teacher-workspace-drawer"
				container={document.querySelector<HTMLElement>(".app-shell")}
			>
				{sheet}
			</DrawerContent>
		</Drawer>
	);
}
