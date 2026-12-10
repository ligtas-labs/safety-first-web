import {
	keepPreviousData,
	useMutation,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";
import { Ban, RotateCcw } from "lucide-react";
import { useRef, useState } from "react";
import { OffsetPagination } from "@/components/shared/offset-pagination";
import { Badge, Button, Card } from "@/components/ui";
import { api } from "@/lib/auth-client";

type Invitation = {
	id: string;
	email: string;
	organizationId: string;
	organizationName: string;
	organizationDisabled: boolean;
	expiresAt: string;
	deliveryFailed: boolean;
	status: "pending" | "accepted" | "expired" | "revoked";
};

type InvitationPage = {
	items: Invitation[];
	offset: number;
	limit: number;
	total: number;
};
type Change = { invitation: Invitation; action: "Revoke" | "Replace" };

export function PlatformInvitationsPage() {
	const cache = useQueryClient();
	const [page, setPage] = useState({ offset: 0, limit: 10 });
	const [selected, setSelected] = useState<Change>();
	const [notice, setNotice] = useState("");
	const dialog = useRef<HTMLDialogElement>(null);
	const queryKey = ["manager-invitation-catalog"];
	const invitations = useQuery({
		queryKey: [...queryKey, page],
		queryFn: () =>
			api<InvitationPage>(
				`organization/manager-invitations?offset=${page.offset}&limit=${page.limit}`,
			),
		placeholderData: keepPreviousData,
	});
	const change = useMutation({
		mutationFn: ({ invitation, action }: Change) => {
			const path = `organization/${invitation.organizationId}/manager-invitations`;
			return action === "Revoke"
				? api(`${path}/${invitation.id}`, "DELETE")
				: api(path, "POST", { email: invitation.email });
		},
		onSuccess: (_, { action }) => {
			dialog.current?.close();
			setNotice(
				action === "Revoke"
					? "Invitation revoked."
					: "Replacement invitation sent.",
			);
		},
		onSettled: (_, __, { invitation }) =>
			Promise.all([
				cache.invalidateQueries({ queryKey }),
				cache.invalidateQueries({
					queryKey: ["manager-invitations", invitation.organizationId],
				}),
			]),
	});

	function confirm(invitation: Invitation, action: Change["action"]) {
		setNotice("");
		change.reset();
		setSelected({ invitation, action });
		dialog.current?.showModal();
	}

	const data = invitations.data;
	return (
		<section aria-label="Manager invitation requests">
			{notice && <p role="status">{notice}</p>}
			{invitations.isPending && <p role="status">Loading invitations…</p>}
			{invitations.isError && (
				<p role="alert">
					{invitations.error.message}{" "}
					<Button onClick={() => invitations.refetch()}>Retry</Button>
				</p>
			)}
			{data?.total === 0 && <p>No manager invitations yet.</p>}
			{data && data.total > 0 && (
				<Card className="course-catalog gap-0 p-0">
					<div className="catalog-grid-scroll">
						<table
							className="course-table"
							aria-label="Manager invitations"
							aria-busy={invitations.isPlaceholderData}
						>
							<thead>
								<tr>
									<th scope="col">Recipient</th>
									<th scope="col">Organization</th>
									<th scope="col">Status</th>
									<th scope="col">Expires</th>
									<th scope="col">Actions</th>
								</tr>
							</thead>
							<tbody>
								{data.items.map((invitation) => (
									<tr key={invitation.id}>
										<th scope="row">{invitation.email}</th>
										<td>{invitation.organizationName}</td>
										<td>
											<Badge
												className="capitalize"
												variant={
													invitation.status === "accepted"
														? "secondary"
														: "outline"
												}
											>
												{invitation.status}
											</Badge>
											{invitation.deliveryFailed && (
												<p className="mt-1 text-destructive">Delivery failed</p>
											)}
										</td>
										<td>
											<time dateTime={invitation.expiresAt}>
												{new Date(invitation.expiresAt).toLocaleDateString()}
											</time>
										</td>
										<td>
											<div className="flex flex-wrap gap-2">
												{invitation.status === "pending" && (
													<Button
														variant="destructive"
														disabled={change.isPending}
														onClick={() => confirm(invitation, "Revoke")}
														aria-label={`Revoke invitation for ${invitation.email}`}
													>
														<Ban aria-hidden="true" /> Revoke
													</Button>
												)}
												{invitation.status !== "accepted" &&
													!invitation.organizationDisabled && (
														<Button
															variant="outline"
															disabled={change.isPending}
															onClick={() => confirm(invitation, "Replace")}
															aria-label={`Replace invitation for ${invitation.email}`}
														>
															<RotateCcw aria-hidden="true" /> Replace
														</Button>
													)}
												{(invitation.status === "accepted" ||
													(invitation.organizationDisabled &&
														invitation.status !== "pending")) && (
													<span className="text-muted-foreground">None</span>
												)}
											</div>
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
					<OffsetPagination
						label="Invitation pagination"
						offset={data.offset}
						limit={data.limit}
						total={data.total}
						visible={data.items.length}
						pending={invitations.isPlaceholderData}
						onChange={setPage}
					/>
				</Card>
			)}
			<dialog
				ref={dialog}
				className="class-dialog"
				aria-labelledby="invitation-confirmation"
			>
				<h2 id="invitation-confirmation">{selected?.action} invitation?</h2>
				{selected && (
					<p>
						{selected.invitation.email} · {selected.invitation.organizationName}
					</p>
				)}
				{change.error && <p role="alert">{change.error.message}</p>}
				<div className="class-dialog-actions">
					<Button variant="outline" onClick={() => dialog.current?.close()}>
						Cancel
					</Button>
					<Button
						variant={selected?.action === "Revoke" ? "destructive" : "default"}
						disabled={!selected || change.isPending}
						onClick={() => selected && change.mutate(selected)}
					>
						{selected?.action}
					</Button>
				</div>
			</dialog>
		</section>
	);
}
