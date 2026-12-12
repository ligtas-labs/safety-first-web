import {
	BookOpen,
	CalendarDays,
	Circle,
	Shield,
	UserCheck,
	UserRound,
	UserX,
} from "lucide-react";
import { ConfirmAction } from "@/components/shared/confirm-action";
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
import { Badge, Button } from "@/components/ui";
import { AccountAvatar } from "@/features/account/components/account-avatar";
import { useMobileCatalog } from "@/hooks/use-mobile-catalog";
import type { Member } from "../hooks/use-organization-admin";
import { OrganizationStatusBadge } from "./organization-status-badge";

function memberRole(member: Member) {
	return member.isManager
		? "Organization Moderator"
		: member.role === "teacher"
			? "Teacher"
			: "Student";
}

function MemberIdentity({ member }: { member: Member }) {
	return (
		<div className="flex min-w-0 items-center gap-2">
			<AccountAvatar name={member.displayName} size="small" />
			<div className="min-w-0">
				<span
					className="block truncate font-semibold"
					title={member.displayName}
				>
					{member.displayName}
				</span>
				<span
					className="block truncate font-normal text-muted-foreground"
					title={member.email}
				>
					{member.email}
				</span>
			</div>
		</div>
	);
}

export function SchoolMembersTable({
	members,
	pending,
	sort,
	onSort,
	onSelect,
	onAssignCourses,
	onBulkAssignCourses,
	onBulkStatus,
}: {
	members: Member[];
	pending: boolean;
	sort?: CatalogSort;
	onSort?: (key: string) => void;
	onSelect: (member: Member) => void;
	onAssignCourses?: (member: Member) => void;
	onBulkAssignCourses?: (members: Member[]) => void;
	onBulkStatus?: (ids: string[], disabled: boolean) => Promise<boolean>;
}) {
	const mobile = useMobileCatalog();
	const selection = useRowSelection(
		members.filter((member) => !member.isManager && !member.disabled),
	);
	const checkbox = (member: Member) =>
		member.isManager || member.disabled ? null : (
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
					...(member.role === "teacher" && onAssignCourses
						? [
								{
									label: "Assign Courses",
									icon: BookOpen,
									action: () => onAssignCourses(member),
								},
							]
						: []),
					{
						label: member.suspended ? "Restore Access" : "Deactivate Access",
						destructive: !member.suspended,
						icon: member.suspended ? UserCheck : UserX,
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
	const selectedMembers = members.filter((member) => selection.has(member.id));
	const summary = (
		<SelectionSummary
			selection={selection}
			actions={
				<>
					{onBulkAssignCourses &&
						selectedMembers.length > 0 &&
						selectedMembers.every(
							(member) => member.role === "teacher" && !member.suspended,
						) && (
							<Button
								variant="outline"
								size="sm"
								disabled={pending}
								onClick={() => onBulkAssignCourses(selectedMembers)}
							>
								<BookOpen aria-hidden="true" /> Assign Courses
							</Button>
						)}
					{onBulkStatus &&
						selectedMembers.length > 0 &&
						[true, false].map((disabled) => {
							if (
								!selectedMembers.some((member) => member.suspended !== disabled)
							)
								return null;
							const label = disabled
								? "Deactivate Selected"
								: "Restore Selected";
							const Icon = disabled ? UserX : UserCheck;
							return (
								<ConfirmAction
									key={label}
									label={label}
									description={`This will ${disabled ? "deactivate" : "restore"} school access for all ${selectedMembers.length} selected members.`}
									disabled={pending}
									compactTrigger={{ icon: <Icon aria-hidden="true" />, label }}
									onConfirm={() => {
										void onBulkStatus(
											selectedMembers.map((member) => member.id),
											disabled,
										).then((saved) => {
											if (saved) selection.clear();
										});
									}}
								/>
							);
						})}
				</>
			}
		/>
	);
	if (mobile)
		return (
			<>
				{summary}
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
									<OrganizationStatusBadge
										active={!member.suspended && !member.disabled}
										inactiveLabel="Inactive"
									/>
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
			{summary}
			<RecordTable aria-label="School members" aria-busy={pending}>
				<colgroup>
					<col className="w-16" />
					<col />
					<col className="w-[23%]" />
					<col className="w-[14%]" />
					<col className="w-[19%]" />
					<col className="w-20" />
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
						<RecordHeader label="Role" icon={Shield} />
						<RecordHeader label="Status" icon={Circle} />
						<RecordHeader
							label="Joined On"
							icon={CalendarDays}
							sort="joined"
							active={sort}
							onSort={onSort}
						/>
						<th scope="col" className="record-actions">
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
								<OrganizationStatusBadge
									active={!member.suspended && !member.disabled}
									inactiveLabel="Inactive"
								/>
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
