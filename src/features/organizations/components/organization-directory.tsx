import { EmptyState } from "@/components/shared/empty-state";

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
	return (
		<div className="directory-grid">
			<div className="directory-card">
				<h3>
					Members <small>{people.length}</small>
				</h3>
				{people.length ? (
					<ul>
						{people.map((person) => (
							<PersonRow key={person.id} person={person} />
						))}
					</ul>
				) : (
					<EmptyState title="No members yet." />
				)}
			</div>
			<div className="directory-card">
				<h3>
					Class rosters <small>{classes.length}</small>
				</h3>
				{classes.length ? (
					classes.map((classroom) => (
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
	);
}
