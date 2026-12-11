import { useRef, useState } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { ListFilters } from "@/components/shared/list-filters";
import { LoadError, LoadingState } from "@/components/shared/loading";
import { OffsetPagination } from "@/components/shared/offset-pagination";
import { Button } from "@/components/ui";
import { ManagerInvitationInbox } from "../components/manager-invitation-inbox";
import {
	type InvitationChange,
	useManagerInvitationChange,
	useManagerInvitations,
} from "../hooks/use-organization-admin";

export function PlatformInvitationsPage() {
	const [selected, setSelected] = useState<InvitationChange>();
	const dialog = useRef<HTMLDialogElement>(null);
	const { query, setPage, filters, setFilter } = useManagerInvitations();
	const change = useManagerInvitationChange();
	const data = query.data;
	return (
		<section className="course-catalog-page" aria-label="Manager invitations">
			<ListFilters
				label="Search by email or organization"
				filters={filters}
				options={[
					{
						name: "status",
						label: "Status",
						values: ["pending", "accepted", "expired", "revoked"],
					},
				]}
				onChange={setFilter}
			/>
			{query.isPending && (
				<LoadingState
					layout="invitation-inbox"
					message="Loading invitations…"
				/>
			)}
			{query.isError && (
				<LoadError
					message={query.error.message}
					onRetry={() => void query.refetch()}
				/>
			)}
			{data?.total === 0 && (
				<EmptyState title="No matching manager invitations." />
			)}
			{data && data.total > 0 && (
				<>
					<ManagerInvitationInbox
						invitations={data.items}
						pending={query.isPlaceholderData}
						onAction={(action) => {
							change.reset();
							setSelected(action);
							dialog.current?.showModal();
						}}
					/>
					<OffsetPagination
						label="Invitation pagination"
						offset={data.offset}
						limit={data.limit}
						total={data.total}
						visible={data.items.length}
						pending={query.isPlaceholderData}
						onChange={setPage}
					/>
				</>
			)}
			<dialog
				ref={dialog}
				className="class-dialog"
				aria-labelledby="invitation-confirmation"
			>
				<h2 id="invitation-confirmation">{selected?.action} Invitation?</h2>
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
						onClick={() =>
							selected &&
							change.mutate(selected, {
								onSuccess: () => dialog.current?.close(),
							})
						}
					>
						{selected?.action}
					</Button>
				</div>
			</dialog>
		</section>
	);
}
