import type { UseQueryResult } from "@tanstack/react-query";
import { LoadingState } from "@/components/shared/loading";
import { Button } from "@/components/ui";
import { ClassCard } from "../components/class-card";
import type { ClassRow } from "../dashboard-types";

export function StudentClassesPage({
	classes,
	toggleClasses,
}: {
	classes: UseQueryResult<ClassRow[]>;
	toggleClasses: () => void;
}) {
	return (
		<section aria-labelledby="dashboard-classes-heading">
			<div className="class-section-heading">
				<h2 id="dashboard-classes-heading">My classes</h2>
				<Button variant="outline" onClick={toggleClasses}>
					View all classes
				</Button>
			</div>
			{classes.isPending && (
				<LoadingState layout="cards" message="Loading classes…" />
			)}
			{classes.data?.length === 0 && <p>No classes yet.</p>}
			{Boolean(classes.data?.length) && (
				<div className="class-tile-grid">
					{classes.data?.slice(0, 2).map((classroom) => (
						<ClassCard
							key={classroom.id}
							classroom={classroom}
							teacher={false}
							preview
						/>
					))}
				</div>
			)}
		</section>
	);
}
