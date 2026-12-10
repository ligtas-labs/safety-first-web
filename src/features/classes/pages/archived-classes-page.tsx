import type { UseQueryResult } from "@tanstack/react-query";
import { useState } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { ListFilters } from "@/components/shared/list-filters";
import { LoadError, LoadingState } from "@/components/shared/loading";
import { ClassCard } from "../components/class-card";
import type { ClassRow } from "../types/classes-types";

export function ArchivedClassesPage({
	archivedClasses,
}: {
	archivedClasses: UseQueryResult<ClassRow[]>;
}) {
	const [filters, setFilters] = useState<Record<string, string>>({});
	const term = filters.search?.toLowerCase() ?? "";
	const rows = archivedClasses.data?.filter(
		(row) =>
			(!filters.term || row.term === filters.term) &&
			`${row.name} ${row.courseCode ?? ""} ${row.stubCode ?? ""}`
				.toLowerCase()
				.includes(term),
	);
	const terms = [
		...new Set(archivedClasses.data?.map((row) => row.term).filter(Boolean)),
	];
	return (
		<section aria-labelledby="workspace-page-heading">
			<ListFilters
				label="Search archived classes"
				filters={filters}
				options={[{ name: "term", label: "Term", values: terms }]}
				onChange={(name, value) =>
					setFilters((current) => ({ ...current, [name]: value }))
				}
			/>
			{archivedClasses.isPending && (
				<LoadingState layout="cards" message="Loading archived classes…" />
			)}
			{archivedClasses.isError && (
				<LoadError
					message="Archived classes could not be loaded."
					onRetry={() => {
						void archivedClasses.refetch();
					}}
				/>
			)}
			{archivedClasses.data?.length === 0 && (
				<EmptyState
					title="No archived classes yet."
					description="Classes appear here when they end or are archived."
				/>
			)}
			{archivedClasses.data?.length && rows?.length === 0 ? (
				<EmptyState title="No matching archived classes." />
			) : null}
			{Boolean(rows?.length) && (
				<div className="class-tile-grid">
					{rows?.map((classroom) => (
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
	);
}
