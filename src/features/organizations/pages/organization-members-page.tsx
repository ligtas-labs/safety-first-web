import {
	keepPreviousData,
	useMutation,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";
import { Mail } from "lucide-react";
import { useRef, useState } from "react";
import { OffsetPagination } from "@/components/shared/offset-pagination";
import { Badge, Button, Card, Input } from "@/components/ui";
import { AccountAvatar } from "@/features/account/components/account-avatar";
import "@/features/courses/course-catalog.css";
import { api } from "@/lib/auth-client";
import { TeacherAccess } from "../components/teacher-access";

type Member = {
	id: string;
	displayName: string;
	email: string;
	role: "teacher" | "student";
	isManager: boolean;
	suspended: boolean;
	disabled: boolean;
};
type Members = {
	items: Member[];
	offset: number;
	limit: number;
	total: number;
};

export function OrganizationMembersPage() {
	const cache = useQueryClient();
	const [page, setPage] = useState({ offset: 0, limit: 10 });
	const [selected, setSelected] = useState<Member>();
	const [notice, setNotice] = useState("");
	const inviteDialog = useRef<HTMLDialogElement>(null);
	const accessDialog = useRef<HTMLDialogElement>(null);
	const queryKey = ["organization-members"];
	const members = useQuery({
		queryKey: [...queryKey, page],
		queryFn: () =>
			api<Members>(
				`organization/members?offset=${page.offset}&limit=${page.limit}`,
			),
		placeholderData: keepPreviousData,
	});
	const invite = useMutation({
		mutationFn: (email: string) =>
			api("organization/invitations", "POST", { email }),
		onSuccess: () => {
			inviteDialog.current?.close();
			setNotice("Teacher invitation sent.");
		},
	});
	const update = useMutation({
		mutationFn: (member: Member) =>
			api(`organization/members/${member.id}/status`, "PATCH", {
				disabled: !member.suspended,
			}),
		onSuccess: async (_, member) => {
			accessDialog.current?.close();
			setNotice(
				member.suspended
					? "School access restored."
					: "School access deactivated.",
			);
			await cache.invalidateQueries({ queryKey });
		},
	});
	const data = members.data;

	return (
		<section
			className="course-catalog-page"
			aria-label="School user management"
		>
			<div className="flex justify-end">
				<Button
					onClick={() => {
						invite.reset();
						inviteDialog.current?.querySelector("form")?.reset();
						inviteDialog.current?.showModal();
					}}
				>
					<Mail aria-hidden="true" /> Invite teacher
				</Button>
			</div>
			{notice && <p role="status">{notice}</p>}
			{members.isPending && <p role="status">Loading school members…</p>}
			{members.isError && (
				<p role="alert">
					{members.error.message}{" "}
					<Button onClick={() => members.refetch()}>Retry</Button>
				</p>
			)}
			{data?.total === 0 && <p>No school members yet.</p>}
			{data && data.total > 0 && (
				<Card className="course-catalog gap-0 p-0">
					<div className="catalog-grid-scroll">
						<table className="course-table" aria-label="School members">
							<thead>
								<tr>
									<th scope="col">Name</th>
									<th scope="col">Role</th>
									<th scope="col">Status</th>
									<th scope="col">Actions</th>
								</tr>
							</thead>
							<tbody>
								{data.items.map((member) => (
									<tr key={member.id}>
										<th scope="row">
											<div className="flex items-center gap-2">
												<AccountAvatar name={member.displayName} size="small" />
												<div>
													<div>{member.displayName}</div>
													<div className="font-normal text-muted-foreground">
														{member.email}
													</div>
												</div>
											</div>
										</th>
										<td>
											{member.isManager
												? "Organization manager"
												: member.role === "teacher"
													? "Teacher"
													: "Student"}
										</td>
										<td>
											<Badge
												variant={
													member.suspended || member.disabled
														? "outline"
														: "secondary"
												}
											>
												{member.suspended || member.disabled
													? "Inactive"
													: "Active"}
											</Badge>
										</td>
										<td>
											{member.isManager || member.disabled ? (
												<span className="text-muted-foreground">None</span>
											) : (
												<Button
													variant={member.suspended ? "outline" : "destructive"}
													aria-label={`${member.suspended ? "Restore" : "Deactivate"} ${member.displayName}`}
													onClick={() => {
														update.reset();
														setSelected(member);
														accessDialog.current?.showModal();
													}}
												>
													{member.suspended
														? "Restore access"
														: "Deactivate access"}
												</Button>
											)}
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
					<OffsetPagination
						label="Member pagination"
						offset={data.offset}
						limit={data.limit}
						total={data.total}
						visible={data.items.length}
						pending={members.isPlaceholderData}
						onChange={setPage}
					/>
				</Card>
			)}
			<TeacherAccess />
			<dialog
				ref={inviteDialog}
				className="class-dialog"
				aria-labelledby="invite-school-teacher"
			>
				<h2 id="invite-school-teacher">Invite teacher</h2>
				<form
					onSubmit={(event) => {
						event.preventDefault();
						const email = new FormData(event.currentTarget).get("email");
						if (typeof email === "string") invite.mutate(email);
					}}
				>
					<label htmlFor="school-teacher-email">Teacher email</label>
					<Input
						id="school-teacher-email"
						type="email"
						name="email"
						required
						maxLength={254}
					/>
					{invite.error && <p role="alert">{invite.error.message}</p>}
					<div className="class-dialog-actions">
						<Button
							type="button"
							variant="outline"
							onClick={() => inviteDialog.current?.close()}
						>
							Cancel
						</Button>
						<Button type="submit" disabled={invite.isPending}>
							Send invitation
						</Button>
					</div>
				</form>
			</dialog>
			<dialog
				ref={accessDialog}
				className="class-dialog"
				aria-labelledby="school-member-access"
			>
				<h2 id="school-member-access">
					{selected?.suspended ? "Restore" : "Deactivate"} school access?
				</h2>
				{selected && <p>{selected.displayName}</p>}
				{update.error && <p role="alert">{update.error.message}</p>}
				<div className="class-dialog-actions">
					<Button
						variant="outline"
						onClick={() => accessDialog.current?.close()}
					>
						Cancel
					</Button>
					<Button
						variant={selected?.suspended ? "default" : "destructive"}
						onClick={() => selected && update.mutate(selected)}
						disabled={!selected || update.isPending}
					>
						{selected?.suspended ? "Restore access" : "Deactivate access"}
					</Button>
				</div>
			</dialog>
		</section>
	);
}
