import type { UseQueryResult } from "@tanstack/react-query";
import { type MouseEventHandler, useState } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { ListFilters } from "@/components/shared/list-filters";
import { LoadError, LoadingState } from "@/components/shared/loading";
import { OffsetPagination } from "@/components/shared/offset-pagination";
import { buttonVariants } from "@/components/ui/button";
import { usePagedRows } from "@/hooks/use-offset-page";
import { ClassCard } from "../components/class-card";
import type { ClassRow } from "../types/classes-types";

export function TeacherClassesPage({
	classes,
	archived,
	onOpen,
}: {
	classes: UseQueryResult<ClassRow[]>;
	archived: boolean;
	onOpen: MouseEventHandler<HTMLAnchorElement>;
}) {
	const [filters, setFilters] = useState<Record<string, string>>({});
	const term = filters.search?.toLowerCase() ?? "";
	const rows = classes.data?.filter(
		(row) =>
			(!filters.term || row.term === filters.term) &&
			`${row.name} ${row.courseCode ?? ""} ${row.stubCode ?? ""}`
				.toLowerCase()
				.includes(term),
	);
	const { items, resetPage, pagination, showPagination } = usePagedRows(rows);
	const terms = [
		...new Set(classes.data?.map((row) => row.term).filter(Boolean)),
	];
	return (
		<section aria-labelledby="workspace-page-heading">
			<nav aria-label="Class status" className="mb-3 flex flex-wrap gap-2">
				<a
					href="/classes"
					onClick={onOpen}
					aria-current={!archived ? "page" : undefined}
					className={buttonVariants({
						variant: archived ? "outline" : "default",
					})}
				>
					Active
				</a>
				<a
					href="/classes/archived"
					onClick={onOpen}
					aria-current={archived ? "page" : undefined}
					className={buttonVariants({
						variant: archived ? "default" : "outline",
					})}
				>
					Archived
				</a>
			</nav>
			<ListFilters
				label={archived ? "Search archived classes" : "Search active classes"}
				filters={filters}
				options={[{ name: "term", label: "Term", values: terms }]}
				onChange={(name, value) => {
					resetPage();
					setFilters((current) => ({ ...current, [name]: value }));
				}}
			/>
			{classes.isPending && (
				<LoadingState
					layout="cards"
					message={
						archived
							? "Loading archived classes..."
							: "Loading active classes..."
					}
				/>
			)}
			{classes.isError && (
				<LoadError
					message={classes.error.message}
					onRetry={() => {
						void classes.refetch();
					}}
				/>
			)}
			{classes.data?.length === 0 && (
				<EmptyState
					title={
						archived ? "No archived classes yet." : "No active classes yet."
					}
					description={
						archived
							? "Classes appear here when they end or are archived."
							: "Open one of your assigned courses to create a class."
					}
				/>
			)}
			{classes.data?.length && rows?.length === 0 ? (
				<EmptyState title="No matching classes." />
			) : null}
			{Boolean(rows?.length) && (
				<div className="class-tile-grid">
					{items.map((classroom) => (
						<ClassCard
							key={classroom.id}
							classroom={classroom}
							preview
							teacher
						/>
					))}
				</div>
			)}
			{showPagination && (
				<OffsetPagination label="Class pagination" {...pagination} />
			)}
		</section>
	);
}
