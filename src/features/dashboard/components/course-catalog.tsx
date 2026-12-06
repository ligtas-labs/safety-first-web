import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Pencil, Plus } from "lucide-react";
import { type MouseEventHandler, useEffect, useState } from "react";
import { LoadError, LoadingState } from "@/components/shared/loading";
import { Button, Card } from "@/components/ui";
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

export function useCourseCatalog(enabled: boolean) {
	const [page, setPage] = useState({ offset: 0, limit: 10 });
	const { offset, limit } = page;
	const query = useQuery({
		queryKey: ["courseCatalog", offset, limit],
		queryFn: () =>
			api<CatalogPage>(`courses/catalog?offset=${offset}&limit=${limit}`),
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
	return { query, offset, setPage };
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
	const { query, offset, setPage } = catalog;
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
			{loading && <LoadingState layout="table" message="Loading courses..." />}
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
					Create a course, then add class offerings to it.
				</p>
			)}
			{data && data.items.length > 0 && (
				<Card className="course-catalog p-0">
					<table className="course-table" aria-label="All courses">
						<thead>
							<tr>
								<th scope="col">Course</th>
								<th scope="col" className="course-table-code">
									Course code
								</th>
								<th scope="col" className="course-table-count">
									<span className="sr-only">Active </span>Classes
									<span className="sr-only"> you teach</span>
								</th>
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
					<OffsetPagination
						offset={data.offset}
						limit={data.limit}
						pending={query.isPlaceholderData}
						total={data.total}
						visible={data.items.length}
						onChange={setPage}
					/>
				</Card>
			)}
		</section>
	);
}
