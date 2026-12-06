import type { UseQueryResult } from "@tanstack/react-query";
import { LoadError, LoadingState } from "@/components/shared/loading";
import { ClassCard } from "../components/class-card";
import type { ClassRow } from "../dashboard-types";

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
				<p className="empty-state">No archived classes yet.</p>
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
