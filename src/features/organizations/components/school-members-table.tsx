import { Badge, Button } from "@/components/ui";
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
				<span className="block font-semibold">{member.displayName}</span>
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
	onSelect,
}: {
	members: Member[];
	pending: boolean;
	onSelect: (member: Member) => void;
}) {
	const mobile = useMobileCatalog();
	const action = (member: Member) =>
		member.isManager || member.disabled ? null : (
			<Button
				variant={member.suspended ? "outline" : "destructive"}
				disabled={pending}
				aria-label={`${member.suspended ? "Restore" : "Deactivate"} ${member.displayName}`}
				onClick={() => onSelect(member)}
			>
				{member.suspended ? "Restore access" : "Deactivate access"}
			</Button>
		);
	if (mobile)
		return (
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
						<MemberIdentity member={member} />
						<div className="flex flex-wrap items-center justify-between gap-2">
							<span>{memberRole(member)}</span>
							<MemberStatus member={member} />
						</div>
						<div>{action(member)}</div>
					</li>
				))}
			</ul>
		);
	return (
		<div className="catalog-grid-scroll">
			<table
				className="course-table"
				aria-label="School members"
				aria-busy={pending}
			>
				<colgroup>
					<col className="w-[40%]" />
					<col className="w-[25%]" />
					<col className="w-[15%]" />
					<col className="w-[20%]" />
				</colgroup>
				<thead>
					<tr>
						<th scope="col">Name</th>
						<th scope="col">Role</th>
						<th scope="col">Status</th>
						<th scope="col">Actions</th>
					</tr>
				</thead>
				<tbody>
					{members.map((member) => (
						<tr key={member.id}>
							<th scope="row">
								<MemberIdentity member={member} />
							</th>
							<td>{memberRole(member)}</td>
							<td>
								<MemberStatus member={member} />
							</td>
							<td>
								{action(member) ?? (
									<span className="text-muted-foreground">None</span>
								)}
							</td>
						</tr>
					))}
				</tbody>
			</table>
		</div>
	);
}
