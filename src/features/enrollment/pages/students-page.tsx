import type { UseQueryResult } from "@tanstack/react-query";
import { EmptyState } from "@/components/shared/empty-state";
import { LoadingState } from "@/components/shared/loading";
import { Button } from "@/components/ui";
import type { ClassRow } from "@/features/classes/types/classes-types";
import type { Directory } from "@/features/organizations/types/organizations-types";
import { navigate } from "@/lib/client-navigation";

export function StudentsPage({
	classes,
	isManager,
	directory,
}: {
	classes: UseQueryResult<ClassRow[]>;
	isManager: boolean;
	directory: UseQueryResult<Directory>;
}) {
	const pendingClasses = classes.data?.filter((row) => row.requests?.length);
	const ownedClassIds = new Set(classes.data?.map((row) => row.id));
	const approvedClasses = directory.data?.classes.filter(
		(row) => ownedClassIds.has(row.id) && row.roster.length > 0,
	);

	return (
		<section>
			<p>Pending enrollment requests for your classes.</p>
			{classes.isPending && (
				<LoadingState layout="list" message="Loading students…" />
			)}
			{classes.isSuccess && pendingClasses?.length === 0 && (
				<EmptyState
					title="No pending requests."
					description="New enrollment requests for your classes will appear here."
				/>
			)}
			{pendingClasses?.map((row) => (
				<article key={row.id}>
					<h2>{row.name}</h2>
					<ul>
						{row.requests?.map((request) => (
							<li key={request.id}>{request.displayName}</li>
						))}
					</ul>
					<Button
						variant="link"
						onClick={() => navigate(`/classes/${encodeURIComponent(row.id)}`)}
					>
						Manage enrollment
					</Button>
				</article>
			))}
			{isManager && directory.data && (
				<>
					<h2>Approved students</h2>
					{classes.isSuccess && approvedClasses?.length === 0 && (
						<EmptyState
							title="No approved students yet."
							description="Students appear here after their enrollment is approved."
						/>
					)}
					{approvedClasses?.map((row) => (
						<article key={row.id}>
							<h3>{row.name}</h3>
							<ul>
								{row.roster.map((student) => (
									<li key={student.id}>{student.displayName}</li>
								))}
							</ul>
						</article>
					))}
				</>
			)}
		</section>
	);
}
