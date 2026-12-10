import {
	ArrowDown,
	ArrowUp,
	ArrowUpDown,
	Pencil,
	Plus,
	Search,
	SlidersHorizontal,
} from "lucide-react";
import { type MouseEventHandler, useState } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { LoadError, LoadingState } from "@/components/shared/loading";
import { OffsetPagination } from "@/components/shared/offset-pagination";
import { Badge, Button, Card, Input } from "@/components/ui";
import { useMobileCatalog } from "@/hooks/use-mobile-catalog";
import { CoursePublicationAction } from "../components/course-publication-action";
import type { CourseSort, useCourseCatalog } from "../hooks/use-course-catalog";
import type { Course } from "../types/courses-types";

export function CourseCatalogPage({
	catalog,
	organizationName,
	canEdit,
	onAddCourse,
	onOpen,
	onCreateClass,
	onEdit,
	busy,
	onPublicationChange,
}: {
	catalog: ReturnType<typeof useCourseCatalog>;
	organizationName?: string;
	canEdit: boolean;
	onAddCourse?: () => void;
	onOpen: MouseEventHandler<HTMLAnchorElement>;
	onCreateClass?: (course: Course) => void;
	onEdit: (course: Course) => void;
	busy: boolean;
	onPublicationChange: (course: Course) => void;
}) {
	const { query, offset, setPage, filters, updateFilters } = catalog;
	const mobile = useMobileCatalog();
	const [filtersOpen, setFiltersOpen] = useState(false);
	const [searchInput, setSearchInput] = useState(filters.search);
	const filtered = Boolean(filters.search) || filters.activity !== "all";
	function sortHeader(label: string, sort: CourseSort, className?: string) {
		const active = filters.sort === sort;
		const Icon = !active
			? ArrowUpDown
			: filters.direction === "asc"
				? ArrowUp
				: ArrowDown;
		return (
			<th
				scope="col"
				className={className}
				aria-sort={
					active
						? filters.direction === "asc"
							? "ascending"
							: "descending"
						: undefined
				}
			>
				<button
					type="button"
					className="catalog-sort"
					onClick={() =>
						updateFilters({
							sort,
							direction: active && filters.direction === "asc" ? "desc" : "asc",
						})
					}
				>
					{label}
					<Icon size={13} aria-hidden="true" />
				</button>
			</th>
		);
	}
	const courseLink = (course: Course) => (
		<a
			href={`/courses/${encodeURIComponent(course.id)}`}
			onClick={onOpen}
			title={course.title}
		>
			{course.title}
		</a>
	);
	const courseActions = (course: Course) => (
		<div className={mobile ? "course-card-actions" : "course-row-actions"}>
			{!course.unpublished && (
				<>
					{onCreateClass && (
						<Button
							size="sm"
							variant={mobile ? "default" : "ghost"}
							onClick={() => onCreateClass(course)}
							title="New class"
							aria-label={`Create class for ${course.title}`}
						>
							<Plus size={16} aria-hidden="true" /> <span>New class</span>
						</Button>
					)}
					{canEdit && (
						<Button
							size="sm"
							variant={mobile ? "outline" : "ghost"}
							onClick={() => onEdit(course)}
							title="Edit course"
							aria-label={`Edit course ${course.title}`}
						>
							<Pencil size={15} aria-hidden="true" /> <span>Edit</span>
						</Button>
					)}
				</>
			)}
			{canEdit && (
				<CoursePublicationAction
					course={course}
					busy={busy || query.isPlaceholderData}
					onChange={onPublicationChange}
					compact={mobile}
					menu={!mobile}
				/>
			)}
		</div>
	);
	const data = query.data;
	const loading = query.isPending || (!data && query.isFetching);
	return (
		<section
			className="teacher-courses course-catalog-page"
			aria-labelledby="workspace-page-heading"
		>
			{organizationName && (
				<p className="course-catalog-context">{organizationName}</p>
			)}
			<Card className="course-catalog p-0">
				<div className="catalog-toolbar">
					<div className="catalog-toolbar-row">
						<label htmlFor="course-catalog-search">Search</label>
						<form
							aria-label="Search courses"
							onSubmit={(event) => {
								event.preventDefault();
								updateFilters({ search: searchInput.trim() });
							}}
						>
							<Input
								type="search"
								id="course-catalog-search"
								aria-label="Search by course name or code"
								placeholder="Search by name or code"
								value={searchInput}
								maxLength={160}
								showCharacterCount={false}
								onChange={(event) => {
									setSearchInput(event.target.value);
									if (!event.target.value && filters.search)
										updateFilters({ search: "" });
								}}
							/>
							<Button
								type="submit"
								variant="outline"
								size="icon"
								aria-label="Search"
							>
								<Search size={16} aria-hidden="true" />
							</Button>
						</form>
					</div>
					{mobile && (
						<Button
							variant="outline"
							type="button"
							aria-label="Filters"
							aria-expanded={filtersOpen}
							aria-controls="course-catalog-filters"
							onClick={() => setFiltersOpen((open) => !open)}
						>
							<SlidersHorizontal size={16} aria-hidden="true" />
							<span className="hidden sm:inline">Filters</span>
						</Button>
					)}
					<div
						id="course-catalog-filters"
						className="catalog-filter-panel"
						hidden={mobile && !filtersOpen}
					>
						<div className="catalog-toolbar-row">
							<label htmlFor="course-catalog-activity">Class activity</label>
							<div className="catalog-filter-controls">
								<select
									id="course-catalog-activity"
									value={filters.activity}
									onChange={(event) =>
										updateFilters({
											activity: event.target.value,
											search: searchInput.trim(),
										})
									}
								>
									<option value="all">All courses</option>
									<option value="with-classes">With active classes</option>
									<option value="without-classes">
										Without active classes
									</option>
								</select>
								{filtered && (
									<Button
										variant="ghost"
										onClick={() => {
											setSearchInput("");
											updateFilters({ search: "", activity: "all" });
										}}
									>
										Clear filters
									</Button>
								)}
							</div>
						</div>
						{canEdit && (
							<div className="catalog-toolbar-row">
								<label htmlFor="course-publication">Publication status</label>
								<div className="catalog-filter-controls">
									<select
										id="course-publication"
										value={filters.unpublished ? "unpublished" : "published"}
										onChange={(event) =>
											updateFilters({
												unpublished: event.target.value === "unpublished",
												activity: "all",
											})
										}
									>
										<option value="published">Published</option>
										<option value="unpublished">Unpublished</option>
									</select>
								</div>
							</div>
						)}
						{mobile && (
							<div className="catalog-toolbar-row">
								<label htmlFor="course-catalog-sort">Sort by</label>
								<div className="catalog-filter-controls">
									<select
										id="course-catalog-sort"
										value={`${filters.sort}:${filters.direction}`}
										onChange={(event) => {
											const [sort, direction] = event.target.value.split(
												":",
											) as [CourseSort, "asc" | "desc"];
											updateFilters({ sort, direction });
										}}
									>
										<option value="title:asc">Course name (A to Z)</option>
										<option value="title:desc">Course name (Z to A)</option>
										<option value="code:asc">Course code (ascending)</option>
										<option value="code:desc">Course code (descending)</option>
										<option value="classes:desc">Most active classes</option>
										<option value="classes:asc">Fewest active classes</option>
									</select>
								</div>
							</div>
						)}
					</div>
					{onAddCourse && (
						<Button
							className="ml-auto shrink-0"
							aria-label="Add course"
							onClick={onAddCourse}
						>
							<Plus size={16} aria-hidden="true" />
							<span className="hidden sm:inline">Add course</span>
						</Button>
					)}
				</div>
				{loading && (
					<LoadingState layout="table" message="Loading courses..." />
				)}
				{query.isError && !loading && (
					<LoadError
						message="Courses could not be loaded."
						onRetry={() => {
							void query.refetch();
						}}
					/>
				)}
				{query.isSuccess &&
					!query.isPlaceholderData &&
					data?.total === 0 &&
					offset === 0 && (
						<EmptyState
							title={
								filtered
									? "No courses match your search and filters."
									: filters.unpublished
										? "No unpublished courses."
										: "No published courses yet."
							}
							description={
								filtered
									? "Clear filters or search by another course name or code."
									: filters.unpublished
										? "Courses you unpublish appear here."
										: "Create a course to start adding class offerings."
							}
						/>
					)}
				{data && data.items.length > 0 && (
					<>
						{mobile ? (
							<ul
								className="course-card-list"
								aria-label="Courses"
								aria-busy={query.isPlaceholderData}
							>
								{data.items.map((course) => (
									<li className="course-list-card" key={course.id}>
										<div className="course-card-header">
											{course.code && (
												<Badge variant="secondary">{course.code}</Badge>
											)}
											<h3>{courseLink(course)}</h3>
											<p>
												{course.activeClassCount} active{" "}
												{course.activeClassCount === 1 ? "class" : "classes"}
											</p>
										</div>
										{courseActions(course)}
									</li>
								))}
							</ul>
						) : (
							<section className="catalog-grid-scroll" aria-label="Course list">
								<table
									className="course-table"
									aria-label="All courses"
									aria-busy={query.isPlaceholderData}
								>
									<thead>
										<tr>
											{sortHeader("Course", "title")}
											{sortHeader("Course code", "code", "course-table-code")}
											{sortHeader("Classes", "classes", "course-table-count")}
											<th scope="col" className="course-table-actions">
												Actions
											</th>
										</tr>
									</thead>
									<tbody>
										{data.items.map((course) => (
											<tr key={course.id}>
												<th scope="row">{courseLink(course)}</th>
												<td className="course-table-code">
													<span
														className="course-code-value"
														title={course.code ?? undefined}
													>
														{course.code || "—"}
													</span>
												</td>
												<td className="course-table-count">
													{course.activeClassCount}
												</td>
												<td className="course-table-actions">
													{courseActions(course)}
												</td>
											</tr>
										))}
									</tbody>
								</table>
							</section>
						)}
						<OffsetPagination
							offset={data.offset}
							limit={data.limit}
							pending={query.isPlaceholderData}
							total={data.total}
							visible={data.items.length}
							onChange={setPage}
						/>
					</>
				)}
			</Card>
		</section>
	);
}
