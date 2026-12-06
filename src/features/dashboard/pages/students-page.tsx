import type { UseQueryResult } from "@tanstack/react-query";
import { LoadingState } from "@/components/shared/loading";
import { Button } from "@/components/ui";
import { navigate } from "@/lib/client-navigation";
import type { ClassRow, Directory } from "../dashboard-types";

export function StudentsPage({
	classes,
	isManager,
	directory,
}: {
	classes: UseQueryResult<ClassRow[]>;
	isManager: boolean;
	directory: UseQueryResult<Directory>;
}) {
	return (
		<section>
			<p>Pending enrollment requests for your classes.</p>
			{classes.isPending && (
				<LoadingState layout="list" message="Loading students…" />
			)}
			{classes.isSuccess &&
				!classes.data.some((row) => row.requests?.length) && (
					<p>No pending requests.</p>
				)}
			{classes.data

				?.filter((row) => row.requests?.length)

				.map((row) => (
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
					{directory.data.classes

						.filter((row) => classes.data?.some((owned) => owned.id === row.id))

						.map((row) => (
							<article key={row.id}>
								<h3>{row.name}</h3>
								{row.roster.length ? (
									<ul>
										{row.roster.map((student) => (
											<li key={student.id}>{student.displayName}</li>
										))}
									</ul>
								) : (
									<p>No approved students.</p>
								)}
							</article>
						))}
				</>
			)}
		</section>
	);
}
