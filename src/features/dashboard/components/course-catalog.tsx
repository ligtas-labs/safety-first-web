import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
	ArrowDown,
	ArrowUp,
	ArrowUpDown,
	Pencil,
	Plus,
	Search,
} from "lucide-react";
import { type MouseEventHandler, useEffect, useState } from "react";
import { LoadError, LoadingState } from "@/components/shared/loading";
import { Button, Card, Input } from "@/components/ui";
import { api } from "@/lib/auth-client";
import { OffsetPagination } from "./offset-pagination";

export type Course = { id: string; title: string; code?: string | null };
type CatalogItem = Course & { activeClassCount: number };
type CatalogPage = {
	items: CatalogItem[];
	total: number;
	offset: number;
	limit: number;
};

type CourseSort = "title" | "code" | "classes";

export function useCourseCatalog(enabled: boolean) {
	const [filters, setFilters] = useState({
		search: "",
		activity: "all",
		sort: "title" as CourseSort,
		direction: "asc",
	});
	const [page, setPage] = useState({ offset: 0, limit: 10 });
	const { offset, limit } = page;
	const params = new URLSearchParams({
		offset: String(offset),
		limit: String(limit),
	});
	if (filters.search) params.set("search", filters.search);
	if (filters.activity !== "all") params.set("activity", filters.activity);
	if (filters.sort !== "title" || filters.direction !== "asc") {
		params.set("sort", filters.sort);
		params.set("direction", filters.direction);
	}
	const query = useQuery({
		queryKey: ["courseCatalog", params.toString()],
		queryFn: () => api<CatalogPage>(`courses/catalog?${params.toString()}`),
		placeholderData: keepPreviousData,
		enabled,
	});
	const total = query.data?.total;
	useEffect(() => {
		if (
			query.isPlaceholderData ||
			total === undefined ||
			offset === 0 ||
			offset < total
		)
			return;
		setPage({
			offset: Math.max(0, Math.ceil(total / limit) - 1) * limit,
			limit,
		});
	}, [limit, offset, query.isPlaceholderData, total]);
	function updateFilters(changes: Partial<typeof filters>) {
		setFilters((previous) => ({ ...previous, ...changes }));
		setPage((previous) => ({ ...previous, offset: 0 }));
	}
	return { query, offset, setPage, filters, updateFilters };
}

export function CourseCatalog({
	catalog,
	organizationName,
	canEdit,
	onOpen,
	onCreateClass,
	onEdit,
}: {
	catalog: ReturnType<typeof useCourseCatalog>;
	organizationName?: string;
	canEdit: boolean;
	onOpen: MouseEventHandler<HTMLAnchorElement>;
	onCreateClass: (course: Course) => void;
	onEdit: (course: Course) => void;
}) {
	const { query, offset, setPage, filters, updateFilters } = catalog;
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
				{data?.total === 0 && offset === 0 && (
					<p className="empty-state">
						{filtered
							? "No courses match your search and filters."
							: "Create a course, then add class offerings to it."}
					</p>
				)}
				{data && data.items.length > 0 && (
					<>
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
											<th scope="row">
												<a
													href={`/courses/${encodeURIComponent(course.id)}`}
													onClick={onOpen}
													title={course.title}
												>
													{course.title}
												</a>
											</th>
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
												<div className="course-row-actions">
													<Button
														size="sm"
														variant="ghost"
														onClick={() => onCreateClass(course)}
														title="New class"
														aria-label={`Create class for ${course.title}`}
													>
														<Plus size={16} aria-hidden="true" />{" "}
														<span>New class</span>
													</Button>
													{canEdit && (
														<Button
															size="sm"
															variant="ghost"
															onClick={() => onEdit(course)}
															title="Edit course"
															aria-label={`Edit course ${course.title}`}
														>
															<Pencil size={15} aria-hidden="true" />{" "}
															<span>Edit</span>
														</Button>
													)}
												</div>
											</td>
										</tr>
									))}
								</tbody>
							</table>
						</section>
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
