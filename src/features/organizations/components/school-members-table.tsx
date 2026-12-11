import { CalendarDays, Circle, Shield, UserRound } from "lucide-react";
import {
	type CatalogSort,
	RecordActions,
	RecordDate,
	RecordHeader,
	RecordTable,
} from "@/components/shared/record-table";
import {
	RowCheckbox,
	SelectionSummary,
	useRowSelection,
} from "@/components/shared/row-selection";
import { Badge } from "@/components/ui";
import { AccountAvatar } from "@/features/account/components/account-avatar";
import { useMobileCatalog } from "@/hooks/use-mobile-catalog";
import type { Member } from "../hooks/use-organization-admin";

function memberRole(member: Member) {
	return member.isManager
		? "Organization Manager"
		: member.role === "teacher"
			? "Teacher"
			: "Student";
}

function MemberIdentity({ member }: { member: Member }) {
	return (
		<div className="flex min-w-0 items-center gap-2">
			<AccountAvatar name={member.displayName} size="small" />
			<div className="min-w-0">
				<span className="block font-semibold [overflow-wrap:anywhere]">
					{member.displayName}
				</span>
				<span className="block break-all font-normal text-muted-foreground">
					{member.email}
				</span>
			</div>
		</div>
	);
}

function MemberStatus({ member }: { member: Member }) {
	const inactive = member.suspended || member.disabled;
	return (
		<Badge variant={inactive ? "outline" : "secondary"}>
			{inactive ? "Inactive" : "Active"}
		</Badge>
	);
}

export function SchoolMembersTable({
	members,
	pending,
	sort,
	onSort,
	onSelect,
}: {
	members: Member[];
	pending: boolean;
	sort?: CatalogSort;
	onSort?: (key: string) => void;
	onSelect: (member: Member) => void;
}) {
	const mobile = useMobileCatalog();
	const selection = useRowSelection(members);
	const checkbox = (member: Member) => (
		<RowCheckbox
			label={`Select ${member.displayName}`}
			checked={selection.has(member.id)}
			onChange={() => selection.toggle(member.id)}
		/>
	);
	const action = (member: Member) =>
		member.isManager || member.disabled ? null : (
			<RecordActions
				label={member.displayName}
				disabled={pending}
				items={[
					{
						label: member.suspended ? "Restore Access" : "Deactivate Access",
						destructive: !member.suspended,
						action: () => onSelect(member),
					},
				]}
			/>
		);
	const roleBadge = (member: Member) => (
		<Badge
			className={
				member.isManager
					? "bg-primary/15 text-foreground"
					: member.role === "teacher"
						? "bg-blue-100 text-blue-900 dark:bg-blue-950 dark:text-blue-100"
						: undefined
			}
			variant={member.role === "student" ? "outline" : "secondary"}
		>
			{memberRole(member)}
		</Badge>
	);
	if (mobile)
		return (
			<>
				<SelectionSummary selection={selection} />
				<ul
					aria-label="School members"
					className="grid gap-3 p-3"
					aria-busy={pending}
				>
					{members.map((member) => (
						<li
							key={member.id}
							className="grid min-w-0 gap-3 rounded-md border border-border bg-card p-4"
						>
							<div className="record-card-header">
								<div className="flex min-w-0 items-start gap-1">
									{checkbox(member)}
									<MemberIdentity member={member} />
								</div>
								<div className="record-card-actions">
									<MemberStatus member={member} />
									{action(member)}
								</div>
							</div>
							<div>{roleBadge(member)}</div>
							<p className="text-muted-foreground">
								Joined On <RecordDate value={member.joinedAt} />
							</p>
						</li>
					))}
				</ul>
			</>
		);
	return (
		<>
			<SelectionSummary selection={selection} />
			<RecordTable aria-label="School members" aria-busy={pending}>
				<colgroup>
					<col className="w-16" />
					<col />
					<col className="w-[23%]" />
					<col className="w-[14%]" />
					<col className="w-[19%]" />
					<col className="w-[7%]" />
				</colgroup>
				<thead>
					<tr>
						<th scope="col">
							<span className="sr-only">Selection</span>
						</th>
						<RecordHeader
							label="Name"
							icon={UserRound}
							sort="name"
							active={sort}
							onSort={onSort}
						/>
						<RecordHeader
							label="Role"
							icon={Shield}
							sort="role"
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
						<RecordHeader
							label="Joined On"
							icon={CalendarDays}
							sort="joined"
							active={sort}
							onSort={onSort}
						/>
						<th scope="col">
							<span className="sr-only">Actions</span>
						</th>
					</tr>
				</thead>
				<tbody>
					{members.map((member) => (
						<tr
							key={member.id}
							data-selected={selection.has(member.id) || undefined}
						>
							<td className="row-selection-cell">{checkbox(member)}</td>
							<th scope="row">
								<MemberIdentity member={member} />
							</th>
							<td>{roleBadge(member)}</td>
							<td>
								<MemberStatus member={member} />
							</td>
							<td>
								<RecordDate value={member.joinedAt} />
							</td>
							<td className="record-actions">{action(member)}</td>
						</tr>
					))}
				</tbody>
			</RecordTable>
		</>
	);
}
