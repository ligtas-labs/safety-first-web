import type { RefObject } from "react";
import { Button, Input } from "@/components/ui";
import { useInviteManager } from "../hooks/use-organization-admin";

export function ManagerInvitationDialog({
	dialog,
	schoolId,
	schoolName,
	onClose,
}: {
	dialog: RefObject<HTMLDialogElement | null>;
	schoolId?: string;
	schoolName?: string;
	onClose: () => void;
}) {
	const send = useInviteManager();
	return (
		<dialog
			ref={dialog}
			className="class-dialog creation-dialog"
			aria-labelledby="invite-manager-title"
			onClose={() => {
				send.reset();
				onClose();
			}}
		>
			<h2 id="invite-manager-title">Invite Organization Moderator</h2>
			<p className="mb-3 break-words text-muted-foreground">
				Invite an Organization Moderator for {schoolName}.
			</p>
			<form
				key={schoolId}
				onSubmit={(event) => {
					event.preventDefault();
					const email = new FormData(event.currentTarget).get("email");
					if (schoolId && typeof email === "string") {
						send.mutate(
							{ schoolId, email },
							{ onSuccess: () => dialog.current?.close() },
						);
					}
				}}
			>
				<div>
					<label htmlFor="manager-invitation-email">Moderator email</label>
					<Input
						id="manager-invitation-email"
						name="email"
						type="email"
						required
						maxLength={254}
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
						Send invitation
					</Button>
				</div>
			</form>
		</dialog>
	);
}
