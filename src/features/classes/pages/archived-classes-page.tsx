import type { UseQueryResult } from "@tanstack/react-query";
import { EmptyState } from "@/components/shared/empty-state";
import { LoadError, LoadingState } from "@/components/shared/loading";
import { ClassCard } from "../components/class-card";
import type { ClassRow } from "../types/classes-types";

export function ArchivedClassesPage({
	archivedClasses,
}: {
	archivedClasses: UseQueryResult<ClassRow[]>;
}) {
	return (
		<section aria-labelledby="workspace-page-heading">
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
			{Boolean(archivedClasses.data?.length) && (
				<div className="class-tile-grid">
					{archivedClasses.data?.map((classroom) => (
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
