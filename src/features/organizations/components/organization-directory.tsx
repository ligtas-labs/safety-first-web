import { useState } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { ListFilters } from "@/components/shared/list-filters";

type Person = { id: string; displayName: string; role?: string };
type Roster = {
	id: string;
	name: string;
	teacherName: string;
	roster: Person[];
};

function PersonRow({ person }: { person: Person }) {
	const initials = person.displayName
		.trim()
		.split(/\s+/)
		.slice(0, 2)
		.map((word) => word[0])
		.join("")
		.toUpperCase();
	return (
		<li className="directory-person">
			<span className="directory-avatar" aria-hidden="true">
				{initials}
			</span>
			<span>{person.displayName}</span>
			{person.role && <span className="directory-role">{person.role}</span>}
		</li>
	);
}

export function OrganizationDirectory({
	people,
	classes,
}: {
	people: Person[];
	classes: Roster[];
}) {
	const [filters, setFilters] = useState<Record<string, string>>({});
	const term = filters.search?.toLowerCase() ?? "";
	const members = people.filter(
		(person) =>
			person.displayName.toLowerCase().includes(term) &&
			(!filters.role || person.role === filters.role),
	);
	const rosters = classes.filter(
		(classroom) =>
			`${classroom.name} ${classroom.teacherName}`
				.toLowerCase()
				.includes(term) ||
			classroom.roster.some((person) =>
				person.displayName.toLowerCase().includes(term),
			),
	);
	return (
		<div>
			<ListFilters
				label="Search members or classes"
				filters={filters}
				options={[
					{
						name: "role",
						label: "Member role",
						values: ["teacher", "student"],
					},
				]}
				onChange={(name, value) =>
					setFilters((current) => ({ ...current, [name]: value }))
				}
			/>
			<div className="directory-grid">
				<div className="directory-card">
					<h3>
						Members <small>{members.length}</small>
					</h3>
					{members.length ? (
						<ul>
							{members.map((person) => (
								<PersonRow key={person.id} person={person} />
							))}
						</ul>
					) : (
						<EmptyState title="No members yet." />
					)}
				</div>
				<div className="directory-card">
					<h3>
						Class rosters <small>{rosters.length}</small>
					</h3>
					{rosters.length ? (
						rosters.map((classroom) => (
							<details className="roster-card" key={classroom.id}>
								<summary>
									<strong>{classroom.name}</strong>
									<span>{classroom.roster.length} approved</span>
								</summary>
								<p>{classroom.teacherName}</p>
								{classroom.roster.length ? (
									<ul>
										{classroom.roster.map((person) => (
											<PersonRow key={person.id} person={person} />
										))}
									</ul>
								) : (
									<EmptyState title="No approved students yet." />
								)}
							</details>
						))
					) : (
						<EmptyState title="No classes yet." />
					)}
				</div>
			</div>
		</div>
	);
}
