import type { UseQueryResult } from "@tanstack/react-query";
import type { MouseEventHandler } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { LoadError, LoadingState } from "@/components/shared/loading";
import { Button } from "@/components/ui";
import { ClassCard } from "../components/class-card";
import type { ClassRow } from "../types/classes-types";

export function StudentClassesPage({
	classes,
	archivedClasses,
	classList,
	onJoin,
	onOpen,
	toggleClasses,
}: {
	classes: UseQueryResult<ClassRow[]>;
	archivedClasses: UseQueryResult<ClassRow[]>;
	classList: boolean;
	onJoin: () => void;
	onOpen: MouseEventHandler<HTMLAnchorElement>;
	toggleClasses: () => void;
}) {
	return (
		<section aria-labelledby="dashboard-classes-heading">
			<div className="class-section-heading">
				<h2 id="dashboard-classes-heading">
					{classList ? "Current classes" : "My classes"}
				</h2>
				<div className="desktop-only">
					<Button variant="outline" onClick={toggleClasses}>
						View all classes
					</Button>
				</div>
				<div className="mobile-only">
					{classList ? (
						<Button onClick={onJoin}>Enter class code</Button>
					) : (
						<a
							className="student-classes-link"
							href="/classes"
							onClick={onOpen}
						>
							View all classes
						</a>
					)}
				</div>
			</div>
			{classes.isPending && (
				<LoadingState layout="cards" message="Loading classes…" />
			)}
			{classes.isError && (
				<LoadError
					message="Classes could not be loaded."
					onRetry={() => void classes.refetch()}
				/>
			)}
			{classes.data?.length === 0 && (
				<EmptyState
					title="No classes yet."
					description="Use a class code from your instructor to request access."
				/>
			)}
			{Boolean(classes.data?.length) && (
				<div className="class-tile-grid student-class-grid">
					{(classList ? classes.data : classes.data?.slice(0, 2))?.map(
						(classroom) => (
							<ClassCard
								key={classroom.id}
								classroom={classroom}
								teacher={false}
								preview
							/>
						),
					)}
				</div>
			)}
			{classList && (
				<div className="mobile-only student-archived-classes">
					<h2>Archived classes</h2>
					{archivedClasses.isPending && (
						<LoadingState layout="cards" message="Loading archived classes?" />
					)}
					{archivedClasses.isError && (
						<LoadError
							message="Archived classes could not be loaded."
							onRetry={() => void archivedClasses.refetch()}
						/>
					)}
					{archivedClasses.data?.length === 0 && (
						<p>No archived classes yet.</p>
					)}
					<div className="class-tile-grid">
						{archivedClasses.data?.map((classroom) => (
							<ClassCard
								key={classroom.id}
								classroom={classroom}
								teacher={false}
								preview
							/>
						))}
					</div>
				</div>
			)}
		</section>
	);
}
