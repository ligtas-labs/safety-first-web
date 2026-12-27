import {
	Ban,
	Building2,
	CalendarDays,
	Circle,
	CircleCheck,
	MailPlus,
	UserRound,
	Users,
} from "lucide-react";
import {
	type CatalogSort,
	RecordActions,
	RecordDate,
	RecordHeader,
	RecordTable,
} from "@/components/shared/record-table";
import { AccountAvatar } from "@/features/account/components/account-avatar";
import { useMobileCatalog } from "@/hooks/use-mobile-catalog";
import type { School } from "../hooks/use-organization-admin";
import { OrganizationStatusBadge } from "./organization-status-badge";

type Props = {
	schools: School[];
	pending: boolean;
	sort?: CatalogSort;
	onSort?: (key: string) => void;
	onInvite: (school: School) => void;
	onStatus: (school: School) => void;
};

function SchoolManagers({ school }: { school: School }) {
	const [manager, ...otherManagers] = school.managers;
	if (!manager)
		return <span className="text-muted-foreground">Unassigned</span>;
	return (
		<div className="flex min-w-0 items-center gap-2">
			<AccountAvatar name={manager.name} size="small" />
			<span className="truncate" title={manager.name}>
				{manager.name}
			</span>
			{otherManagers.length > 0 && (
				<span
					className="shrink-0 text-muted-foreground"
					title={otherManagers.map(({ name }) => name).join(", ")}
				>
					+{otherManagers.length}
				</span>
			)}
		</div>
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
				...(!school.disabledAt && school.managers.length <= 1
					? [
							{
								label: school.managers.length
									? "Replace Organization Moderator"
									: "Invite Organization Moderator",
								icon: MailPlus,
								action: () => onInvite(school),
							},
						]
					: []),
				{
					label: school.disabledAt
						? "Reactivate Organization"
						: "Disable Organization",
					destructive: !school.disabledAt,
					icon: school.disabledAt ? CircleCheck : Ban,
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
						<div className="record-card-header">
							<h3
								className="min-w-0 truncate text-base font-semibold"
								title={school.name}
							>
								{school.name}
							</h3>
							<div className="record-card-actions">
								<OrganizationStatusBadge
									active={!school.disabledAt}
									inactiveLabel="Disabled"
								/>
								{actions(school)}
							</div>
						</div>
						<dl className="grid gap-3 sm:grid-cols-2">
							<div>
								<dt className="mb-1 font-semibold">Organization Moderator</dt>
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
		<RecordTable aria-label="Organization list" aria-busy={pending}>
			<colgroup>
				<col className="w-auto" />
				<col className="w-[13%]" />
				<col className="w-[21%]" />
				<col className="w-[16%]" />
				<col className="w-[18%]" />
				<col className="w-20" />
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
					<RecordHeader label="Status" icon={Circle} />
					<RecordHeader label="Organization Moderator" icon={UserRound} />
					<RecordHeader label="Active Members" icon={Users} />
					<RecordHeader
						label="Created On"
						icon={CalendarDays}
						sort="created"
						active={sort}
						onSort={onSort}
					/>
					<th scope="col" className="record-actions">
						<span className="sr-only">Actions</span>
					</th>
				</tr>
			</thead>
			<tbody>
				{schools.map((school) => (
					<tr key={school.id}>
						<th scope="row">
							<span className="block truncate" title={school.name}>
								{school.name}
							</span>
						</th>
						<td>
							<OrganizationStatusBadge
								active={!school.disabledAt}
								inactiveLabel="Disabled"
							/>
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
		</RecordTable>
	);
}
