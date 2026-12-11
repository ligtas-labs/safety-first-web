import { Ban, Mail, RotateCcw } from "lucide-react";
import { Badge, Button } from "@/components/ui";
import { AccountAvatar } from "@/features/account/components/account-avatar";
import { useMobileCatalog } from "@/hooks/use-mobile-catalog";
import type { School } from "../hooks/use-organization-admin";

type Props = {
	schools: School[];
	pending: boolean;
	onInvite: (school: School) => void;
	onStatus: (school: School) => void;
};

function SchoolStatus({ school }: { school: School }) {
	return (
		<Badge variant={school.disabledAt ? "outline" : "secondary"}>
			{school.disabledAt ? "Disabled" : "Active"}
		</Badge>
	);
}

function SchoolManagers({ school }: { school: School }) {
	if (!school.managers.length)
		return <span className="text-muted-foreground">Unassigned</span>;
	return (
		<ul className="grid gap-2">
			{school.managers.map((manager) => (
				<li key={manager.id} className="flex items-center gap-2">
					<AccountAvatar name={manager.name} size="small" />
					<span>{manager.name}</span>
				</li>
			))}
		</ul>
	);
}

function SeatCounts({ school }: { school: School }) {
	return (
		<ul className="grid gap-1">
			<li>
				<strong>{school.activeStudents}</strong>{" "}
				{school.activeStudents === 1 ? "student" : "students"}
			</li>
			<li>
				<strong>{school.activeTeachers}</strong>{" "}
				{school.activeTeachers === 1 ? "teacher" : "teachers"}
			</li>
		</ul>
	);
}

export function PlatformOrganizationsTable({
	schools,
	pending,
	onInvite,
	onStatus,
}: Props) {
	const mobile = useMobileCatalog();
	const actions = (school: School) => (
		<div className="flex flex-wrap gap-2">
			{!school.managers.length && !school.disabledAt && (
				<Button
					variant="outline"
					disabled={pending}
					aria-label={`Invite Organization Manager for ${school.name}`}
					onClick={() => onInvite(school)}
				>
					<Mail aria-hidden="true" /> Invite Organization Manager
				</Button>
			)}
			<Button
				variant={school.disabledAt ? "outline" : "destructive"}
				disabled={pending}
				aria-label={`${school.disabledAt ? "Reactivate organization" : "Disable organization"} ${school.name}`}
				onClick={() => onStatus(school)}
			>
				{school.disabledAt ? (
					<RotateCcw aria-hidden="true" />
				) : (
					<Ban aria-hidden="true" />
				)}
				{school.disabledAt ? "Reactivate organization" : "Disable organization"}
			</Button>
		</div>
	);
	if (mobile)
		return (
			<ul
				aria-label="Organization list"
				className="grid gap-3 p-3"
				aria-busy={pending}
			>
				{schools.map((school) => (
					<li
						key={school.id}
						className="grid min-w-0 gap-3 rounded-md border border-border bg-card p-4"
					>
						<div className="flex flex-wrap items-start justify-between gap-2">
							<h3 className="text-base font-semibold">{school.name}</h3>
							<SchoolStatus school={school} />
						</div>
						<dl className="grid gap-3 sm:grid-cols-2">
							<div>
								<dt className="mb-1 font-semibold">Organization Manager</dt>
								<dd>
									<SchoolManagers school={school} />
								</dd>
							</div>
							<div>
								<dt className="mb-1 font-semibold">Active Members</dt>
								<dd>
									<SeatCounts school={school} />
								</dd>
							</div>
						</dl>
						{actions(school)}
					</li>
				))}
			</ul>
		);
	return (
		<div className="catalog-grid-scroll">
			<table
				className="course-table"
				aria-label="Organization list"
				aria-busy={pending}
			>
				<colgroup>
					<col className="w-[23%]" />
					<col className="w-[12%]" />
					<col className="w-[23%]" />
					<col className="w-[15%]" />
					<col className="w-[27%]" />
				</colgroup>
				<thead>
					<tr>
						<th scope="col">Organization Name</th>
						<th scope="col">Status</th>
						<th scope="col">Organization Manager</th>
						<th scope="col">Active Members</th>
						<th scope="col">Actions</th>
					</tr>
				</thead>
				<tbody>
					{schools.map((school) => (
						<tr key={school.id}>
							<th scope="row">{school.name}</th>
							<td>
								<SchoolStatus school={school} />
							</td>
							<td>
								<SchoolManagers school={school} />
							</td>
							<td>
								<SeatCounts school={school} />
							</td>
							<td>{actions(school)}</td>
						</tr>
					))}
				</tbody>
			</table>
		</div>
	);
}
