import { Mail } from "lucide-react";
import { useRef, useState } from "react";
import { RecordDate } from "@/components/shared/record-table";
import { Badge, Button, Card } from "@/components/ui";
import { AccountAvatar } from "@/features/account/components/account-avatar";
import type {
	InvitationChange,
	ManagerInvitation,
} from "../hooks/use-organization-admin";

export function ManagerInvitationInbox({
	invitations,
	pending,
	onAction,
}: {
	invitations: ManagerInvitation[];
	pending: boolean;
	onAction: (change: InvitationChange) => void;
}) {
	const [selectedId, setSelectedId] = useState<string>();
	const details = useRef<HTMLElement>(null);
	const selected =
		invitations.find((invite) => invite.id === selectedId) ?? invitations[0];
	if (!selected) return null;

	return (
		<Card className="grid gap-0 p-0 md:grid-cols-[minmax(15rem,0.85fr)_minmax(0,1.4fr)]">
			<ul
				aria-label="Moderator invitation inbox"
				className="divide-y divide-border border-b border-border md:border-r md:border-b-0"
			>
				{invitations.map((invite) => (
					<li key={invite.id}>
						<button
							type="button"
							aria-pressed={invite.id === selected.id}
							className="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring aria-pressed:bg-muted"
							disabled={pending}
							onClick={() => {
								setSelectedId(invite.id);
								if (window.matchMedia?.("(width < 48rem)").matches)
									details.current?.focus();
							}}
						>
							<Mail size={16} className="mt-1 shrink-0" aria-hidden="true" />
							<span className="min-w-0 flex-1">
								<span className="block break-all font-semibold">
									{invite.email}
								</span>
								<span className="block text-muted-foreground">
									{invite.organizationName}
								</span>
								<span className="block text-muted-foreground">
									<RecordDate value={invite.sentAt} />
								</span>
							</span>
							<Badge className="capitalize" variant="outline">
								{invite.status}
							</Badge>
						</button>
					</li>
				))}
			</ul>
			<section
				ref={details}
				tabIndex={-1}
				aria-label="Invitation details"
				className="!m-0 grid content-start gap-4 p-5"
			>
				<div className="flex items-center gap-3">
					<AccountAvatar name={selected.email} size="small" />
					<div className="min-w-0">
						<h2 className="break-all text-base font-semibold">
							{selected.email}
						</h2>
						<Badge variant="secondary">
							{selected.replacesModeratorId
								? "Moderator Handover"
								: "Organization Moderator"}
						</Badge>
					</div>
				</div>
				<dl className="grid gap-3 sm:grid-cols-2">
					<div>
						<dt className="text-muted-foreground">Organization</dt>
						<dd>{selected.organizationName}</dd>
					</div>
					<div>
						<dt className="text-muted-foreground">Status</dt>
						<dd className="capitalize">{selected.status}</dd>
					</div>
					<div>
						<dt className="text-muted-foreground">Sent On</dt>
						<dd>
							<RecordDate value={selected.sentAt} />
						</dd>
					</div>
					<div>
						<dt className="text-muted-foreground">Expires</dt>
						<dd>
							<time dateTime={selected.expiresAt}>
								{new Date(selected.expiresAt).toLocaleString()}
							</time>
						</dd>
					</div>
					{selected.deliveryFailed && (
						<div>
							<dt className="text-muted-foreground">Delivery</dt>
							<dd className="text-destructive">Failed</dd>
						</div>
					)}
				</dl>
				<div className="flex flex-wrap gap-2">
					{selected.status === "pending" && (
						<Button
							variant="destructive"
							disabled={pending}
							aria-label={`Revoke invitation for ${selected.email}`}
							onClick={() =>
								onAction({ invitation: selected, action: "Revoke" })
							}
						>
							Revoke invitation
						</Button>
					)}
					{selected.status !== "accepted" && !selected.organizationDisabled && (
						<Button
							variant="outline"
							disabled={pending}
							aria-label={`Replace invitation for ${selected.email}`}
							onClick={() =>
								onAction({ invitation: selected, action: "Replace" })
							}
						>
							Replace invitation
						</Button>
					)}
				</div>
			</section>
		</Card>
	);
}
