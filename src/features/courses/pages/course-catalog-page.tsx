import {
	BookOpen,
	Eye,
	EyeOff,
	Hash,
	type LucideIcon,
	Pencil,
	Plus,
	Search,
	SlidersHorizontal,
	Users,
} from "lucide-react";
import { type MouseEventHandler, useState } from "react";
import { ConfirmAction } from "@/components/shared/confirm-action";
import { EmptyState } from "@/components/shared/empty-state";
import { LoadError, LoadingState } from "@/components/shared/loading";
import type { createOffsetPage } from "@/components/shared/offset-page";
import { OffsetPagination } from "@/components/shared/offset-pagination";
import {
	RecordActions,
	RecordHeader,
	RecordTable,
} from "@/components/shared/record-table";
import { Badge, Button, Card, Input } from "@/components/ui";
import { useMobileCatalog } from "@/hooks/use-mobile-catalog";
import { ApiError } from "@/lib/auth-client";
import { fieldLength } from "@/lib/forms/field-lengths";
import type { getCourseCatalog } from "../api/courses-api";
import { coursePublication } from "../components/course-publication-action";
import type { CourseSort } from "../hooks/use-course-catalog";
import type { Course } from "../types/courses-types";

export function CourseCatalogPage({
	data,
	offset,
	setPage,
	filters,
	updateFilters,
	loading,
	pending,
	failure,
	onRetry,
	organizationName,
	canEdit,
	onAddCourse,
	onOpen,
	onCreateClass,
	onEdit,
	busy,
	onPublicationChange,
}: {
	data?: Awaited<ReturnType<typeof getCourseCatalog>>;
	offset: number;
	setPage: (page: ReturnType<typeof createOffsetPage>) => void;
	filters: {
		search: string;
		activity: string;
		unpublished: boolean;
		sort: CourseSort;
		direction: string;
	};
	updateFilters: (
		filters: Partial<{
			search: string;
			activity: string;
			unpublished: boolean;
			sort: CourseSort;
			direction: string;
		}>,
	) => void;
	loading: boolean;
	pending: boolean;
	failure: Error | null;
	onRetry: () => void;
	organizationName?: string;
	canEdit: boolean;
	onAddCourse?: () => void;
	onOpen: MouseEventHandler<HTMLAnchorElement>;
	onCreateClass?: (course: Course) => void;
	onEdit: (course: Course) => void;
	busy: boolean;
	onPublicationChange: (course: Course) => void;
}) {
	const mobile = useMobileCatalog();
	const [filtersOpen, setFiltersOpen] = useState(false);
	const [searchInput, setSearchInput] = useState(filters.search);
	const filtered = Boolean(filters.search) || filters.activity !== "all";
	function sortHeader(
		label: string,
		icon: LucideIcon,
		sort: CourseSort,
		className?: string,
	) {
		return (
			<RecordHeader
				label={label}
				icon={icon}
				sort={sort}
				className={className}
				active={{
					key: filters.sort,
					direction: filters.direction === "desc" ? "desc" : "asc",
				}}
				onSort={() =>
					updateFilters({
						sort,
						direction:
							filters.sort === sort && filters.direction === "asc"
								? "desc"
								: "asc",
					})
				}
			/>
		);
	}
	const courseLink = (course: Course) => (
		<a
			href={`/courses/${encodeURIComponent(course.id)}`}
			onClick={onOpen}
			title={course.title}
		>
			<span>{course.title}</span>
		</a>
	);
	const courseActions = (course: Course) => {
		const items = [
			...(!course.unpublished && onCreateClass
				? [
						{
							label: "New Class",
							icon: Plus,
							action: () => onCreateClass(course),
						},
					]
				: []),
			...(!course.unpublished && canEdit
				? [{ label: "Edit Course", icon: Pencil, action: () => onEdit(course) }]
				: []),
		];
		const disabled = busy || pending;
		if (!canEdit) {
			return items.length ? (
				<RecordActions label={course.title} disabled={disabled} items={items} />
			) : null;
		}
		const publication = coursePublication(course);
		return (
			<ConfirmAction
				{...publication}
				subject={course.title}
				disabled={disabled}
				onConfirm={() => onPublicationChange(course)}
				renderTrigger={(open) => (
					<RecordActions
						label={course.title}
						disabled={disabled}
						items={[
							...items,
							{
								label: publication.label,
								icon: course.unpublished ? Eye : EyeOff,
								action: open,
							},
						]}
					/>
				)}
			/>
		);
	};
	return (
		<section
			className="teacher-courses course-catalog-page"
			aria-labelledby="workspace-page-heading"
		>
			{organizationName && (
				<p className="course-catalog-context">{organizationName}</p>
			)}
			<div className="catalog-toolbar list-catalog-toolbar">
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
							maxLength={fieldLength.search}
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
						<label htmlFor="course-catalog-activity">Class Activity</label>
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
								<option value="without-classes">Without active classes</option>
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
							<label htmlFor="course-publication">Publication Status</label>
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
										const [sort, direction] = event.target.value.split(":") as [
											CourseSort,
											"asc" | "desc",
										];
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
				<LoadingState layout="course-records" message="Loading courses..." />
			)}
			{failure && !loading && (
				<LoadError
					message={
						failure instanceof ApiError && failure.status === 429
							? failure.message
							: "Courses could not be loaded."
					}
					onRetry={onRetry}
				/>
			)}
			{!failure && !pending && data?.total === 0 && offset === 0 && (
				<EmptyState
					title={
						filtered
							? "No courses match your search and filters."
							: filters.unpublished
								? "No unpublished courses."
								: canEdit
									? "No published courses yet."
									: "No assigned courses yet."
					}
					description={
						filtered
							? "Clear filters or search by another course name or code."
							: filters.unpublished
								? "Courses you unpublish appear here."
								: canEdit
									? "Create a course to start adding class offerings."
									: "Ask your Organization Moderator to assign a course."
					}
				/>
			)}
			{data && data.items.length > 0 && (
				<Card className="course-catalog gap-0 p-0">
					{mobile ? (
						<ul
							className="course-card-list"
							aria-label="Courses"
							aria-busy={pending}
						>
							{data.items.map((course) => (
								<li className="course-list-card" key={course.id}>
									<div className="record-card-header">
										<h3>{courseLink(course)}</h3>
										{courseActions(course)}
									</div>
									<div className="course-card-details">
										{course.code && (
											<Badge variant="secondary">{course.code}</Badge>
										)}
										<p>
											{course.activeClassCount} active{" "}
											{course.activeClassCount === 1 ? "class" : "classes"}
										</p>
									</div>
								</li>
							))}
						</ul>
					) : (
						<RecordTable
							aria-label="All courses"
							aria-busy={pending}
							className="course-catalog-table"
						>
							<colgroup>
								<col />
								<col className="course-code-column" />
								<col className="course-count-column" />
								<col className="course-actions-column" />
							</colgroup>
							<thead>
								<tr>
									{sortHeader("Course", BookOpen, "title")}
									{sortHeader("Course Code", Hash, "code", "course-table-code")}
									{sortHeader(
										"No. of Classes",
										Users,
										"classes",
										"course-table-count",
									)}
									<th
										scope="col"
										className="record-actions"
										aria-label="Actions"
									/>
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
										<td className="record-actions">{courseActions(course)}</td>
									</tr>
								))}
							</tbody>
						</RecordTable>
					)}
					<OffsetPagination
						offset={data.offset}
						limit={data.limit}
						pending={pending}
						total={data.total}
						visible={data.items.length}
						onChange={setPage}
					/>
				</Card>
			)}
		</section>
	);
}
