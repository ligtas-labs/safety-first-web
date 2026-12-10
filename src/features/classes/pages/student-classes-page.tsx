import type { UseQueryResult } from "@tanstack/react-query";
import { type MouseEventHandler, useState } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { ListFilters } from "@/components/shared/list-filters";
import { LoadError, LoadingState } from "@/components/shared/loading";
import { Badge, Button } from "@/components/ui";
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
	const [filters, setFilters] = useState<Record<string, string>>({});
	const term = filters.search?.toLowerCase() ?? "";
	const matches = (row: ClassRow) =>
		`${row.name} ${row.courseCode ?? ""} ${row.teacherName ?? ""}`
			.toLowerCase()
			.includes(term);
	const current = classes.data?.filter(
		(row) => matches(row) && (!filters.status || filters.status === row.status),
	);
	const enrolled = current?.filter((row) => row.status === "approved");
	const requests = current?.filter(
		(row) => row.status === "pending" || row.status === "denied",
	);
	const archived = archivedClasses.data?.filter(matches);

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
			{classList && (
				<ListFilters
					label="Search classes"
					filters={filters}
					options={[
						{
							name: "status",
							label: "Status",
							values: ["approved", "pending", "denied", "archived"],
						},
					]}
					onChange={(name, value) =>
						setFilters((current) => ({ ...current, [name]: value }))
					}
				/>
			)}
			{classes.isPending && (
				<LoadingState layout="cards" message="Loading classes…" />
			)}
			{classes.isError && (
				<LoadError
					message="Classes could not be loaded."
					onRetry={() => void classes.refetch()}
				/>
			)}
			{enrolled?.length === 0 && !filters.status && (
				<EmptyState
					title="No classes yet."
					description="Use a class code from your instructor to request access."
				/>
			)}
			{Boolean(enrolled?.length) && (
				<div className="class-tile-grid student-class-grid">
					{(classList ? enrolled : enrolled?.slice(0, 2))?.map((classroom) => (
						<ClassCard
							key={classroom.id}
							classroom={classroom}
							teacher={false}
							preview
						/>
					))}
				</div>
			)}
			{Boolean(requests?.length) && (
				<div className="mt-4">
					<h2>Enrollment requests</h2>
					<ul className="grid gap-2">
						{requests?.map((row) => (
							<li
								className="flex flex-wrap items-center justify-between gap-2 border-b border-border py-2"
								key={row.id}
							>
								<span>{row.name}</span>
								<Badge variant="secondary">
									{row.status === "pending" ? "Pending approval" : "Denied"}
								</Badge>
							</li>
						))}
					</ul>
				</div>
			)}
			{classList && (!filters.status || filters.status === "archived") && (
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
						<EmptyState title="No archived classes yet." />
					)}
					<div className="class-tile-grid">
						{archived?.map((classroom) => (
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
