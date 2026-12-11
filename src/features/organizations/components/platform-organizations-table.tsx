import {
	Building2,
	CalendarDays,
	Circle,
	UserRound,
	Users,
} from "lucide-react";
import {
	type CatalogSort,
	RecordActions,
	RecordDate,
	RecordHeader,
} from "@/components/shared/record-table";
import { Badge } from "@/components/ui";
import { AccountAvatar } from "@/features/account/components/account-avatar";
import { useMobileCatalog } from "@/hooks/use-mobile-catalog";
import type { School } from "../hooks/use-organization-admin";

type Props = {
	schools: School[];
	pending: boolean;
	sort?: CatalogSort;
	onSort?: (key: string) => void;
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
	sort,
	onSort,
	onStatus,
}: Props) {
	const mobile = useMobileCatalog();
	const actions = (school: School) => (
		<RecordActions
			label={school.name}
			disabled={pending}
			items={[
				...(!school.managers.length && !school.disabledAt
					? [
							{
								label: "Invite Organization Manager",
								action: () => onInvite(school),
							},
						]
					: []),
				{
					label: school.disabledAt
						? "Reactivate Organization"
						: "Disable Organization",
					destructive: !school.disabledAt,
					action: () => onStatus(school),
				},
			]}
		/>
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
							<div className="flex items-center gap-2">
								<SchoolStatus school={school} />
								{actions(school)}
							</div>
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
						<p className="text-muted-foreground">
							Created On <RecordDate value={school.createdAt} />
						</p>
					</li>
				))}
			</ul>
		);
	return (
		<div className="catalog-grid-scroll">
			<table
				className="course-table record-table"
				aria-label="Organization list"
				aria-busy={pending}
			>
				<colgroup>
					<col className="w-[25%]" />
					<col className="w-[13%]" />
					<col className="w-[21%]" />
					<col className="w-[16%]" />
					<col className="w-[18%]" />
					<col className="w-[7%]" />
				</colgroup>
				<thead>
					<tr>
						<RecordHeader
							label="Organization Name"
							icon={Building2}
							sort="name"
							active={sort}
							onSort={onSort}
						/>
						<RecordHeader
							label="Status"
							icon={Circle}
							sort="status"
							active={sort}
							onSort={onSort}
						/>
						<RecordHeader label="Organization Manager" icon={UserRound} />
						<RecordHeader label="Active Members" icon={Users} />
						<RecordHeader
							label="Created On"
							icon={CalendarDays}
							sort="created"
							active={sort}
							onSort={onSort}
						/>
						<th scope="col">
							<span className="sr-only">Actions</span>
						</th>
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
							<td>
								<RecordDate value={school.createdAt} />
							</td>
							<td className="record-actions">{actions(school)}</td>
						</tr>
					))}
				</tbody>
			</table>
		</div>
	);
}
