import type { UseQueryResult } from "@tanstack/react-query";
import { useState } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { ListFilters } from "@/components/shared/list-filters";
import { LoadingState } from "@/components/shared/loading";
import { Button } from "@/components/ui";
import type { ClassRow } from "@/features/classes";
import { navigate } from "@/lib/client-navigation";

export function StudentsPage({
	classes,
}: {
	classes: UseQueryResult<ClassRow[]>;
}) {
	const [filters, setFilters] = useState<Record<string, string>>({});
	const term = filters.search?.toLowerCase() ?? "";
	const matching = classes.data?.map((row) => ({
		...row,
		requests: row.requests?.filter((person) =>
			`${row.name} ${person.displayName}`.toLowerCase().includes(term),
		),
		roster: row.roster?.filter((person) =>
			`${row.name} ${person.displayName}`.toLowerCase().includes(term),
		),
	}));
	const pendingClasses = matching?.filter((row) => row.requests?.length);
	const approvedClasses = matching?.filter((row) => row.roster?.length);

	return (
		<section>
			<ListFilters
				label="Search by student or class"
				filters={filters}
				options={[
					{ name: "status", label: "Status", values: ["pending", "approved"] },
				]}
				onChange={(name, value) =>
					setFilters((current) => ({ ...current, [name]: value }))
				}
			/>
			{classes.isPending && (
				<LoadingState layout="list" message="Loading students…" />
			)}
			{filters.status !== "approved" &&
				classes.isSuccess &&
				pendingClasses?.length === 0 && (
					<EmptyState
						title="No pending requests."
						description="New enrollment requests for your classes will appear here."
					/>
				)}
			{filters.status !== "approved" &&
				pendingClasses?.map((row) => (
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
			{filters.status !== "pending" && classes.isSuccess && (
				<>
					<h2>Approved Students</h2>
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
								{row.roster?.map((student) => (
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
