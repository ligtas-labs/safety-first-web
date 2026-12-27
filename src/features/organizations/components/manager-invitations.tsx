import type { RefObject } from "react";
import {
	ResponsiveDialog,
	type ResponsiveDialogHandle,
} from "@/components/shared/responsive-dialog";
import { Button, Input } from "@/components/ui";
import { fieldLength } from "@/lib/forms/field-lengths";
import { useInviteManager } from "../hooks/use-organization-admin";

export function ManagerInvitationDialog({
	dialog,
	schoolId,
	schoolName,
	moderator,
	onClose,
}: {
	dialog: RefObject<ResponsiveDialogHandle | null>;
	schoolId?: string;
	schoolName?: string;
	moderator?: { id: string; name: string };
	onClose: () => void;
}) {
	const send = useInviteManager();
	return (
		<ResponsiveDialog
			ref={dialog}
			aria-labelledby="invite-manager-title"
			onClose={() => {
				send.reset();
				onClose();
			}}
		>
			<h2 id="invite-manager-title">
				{moderator
					? "Replace Organization Moderator"
					: "Invite Organization Moderator"}
			</h2>
			<p className="mb-3 break-words text-muted-foreground">
				{moderator
					? `Invite a replacement for ${moderator.name} at ${schoolName}. When the incoming moderator accepts, ${moderator.name} will move to the Teacher role.`
					: `Invite an Organization Moderator for ${schoolName}.`}
			</p>
			<form
				key={schoolId}
				onSubmit={(event) => {
					event.preventDefault();
					const email = new FormData(event.currentTarget).get("email");
					if (schoolId && typeof email === "string") {
						send.mutate(
							{ schoolId, email, replacesModeratorId: moderator?.id },
							{ onSuccess: () => dialog.current?.close() },
						);
					}
				}}
			>
				<div>
					<label htmlFor="manager-invitation-email">
						{moderator ? "Incoming moderator email" : "Moderator email"}
					</label>
					<Input
						id="manager-invitation-email"
						name="email"
						type="email"
						required
						maxLength={fieldLength.email}
					/>
				</div>

				<div className="class-dialog-actions">
					<Button
						type="button"
						variant="outline"
						onClick={() => dialog.current?.close()}
					>
						Close
					</Button>
					<Button type="submit" disabled={!schoolId || send.isPending}>
						{moderator ? "Send replacement invitation" : "Send invitation"}
					</Button>
				</div>
			</form>
		</ResponsiveDialog>
	);
}
