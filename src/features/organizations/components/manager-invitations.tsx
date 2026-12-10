import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, Input } from "@/components/ui";
import { api } from "@/lib/auth-client";

type Invitation = {
	id: string;
	email: string;
	status: "pending" | "accepted" | "revoked" | "expired";
	deliveryFailed: boolean;
};

export function ManagerInvitations({
	schoolId,
	disabled,
}: {
	schoolId: string;
	disabled: boolean;
}) {
	const path = `organization/${schoolId}/manager-invitations`;
	const queryKey = ["manager-invitations", schoolId];
	const cache = useQueryClient();
	const invitations = useQuery({
		queryKey,
		queryFn: () => api<Invitation[]>(path),
	});
	const refresh = () =>
		Promise.all([
			cache.invalidateQueries({ queryKey }),
			cache.invalidateQueries({ queryKey: ["manager-invitation-catalog"] }),
		]);
	const send = useMutation({
		mutationFn: (email: string) => api(path, "POST", { email }),
		onSettled: refresh,
	});
	const revoke = useMutation({
		mutationFn: (id: string) => api(`${path}/${id}`, "DELETE"),
		onSettled: refresh,
	});
	const pending = send.isPending || revoke.isPending;

	return (
		<div className="grid gap-3">
			<form
				className="!flex flex-wrap items-end gap-3"
				onSubmit={(event) => {
					event.preventDefault();
					const email = new FormData(event.currentTarget).get("email");
					if (typeof email === "string") send.mutate(email);
				}}
			>
				<label
					className="grid min-w-48 flex-1 gap-1"
					htmlFor={`manager-email-${schoolId}`}
				>
					Manager email
					<Input
						id={`manager-email-${schoolId}`}
						type="email"
						name="email"
						required
						maxLength={254}
					/>
				</label>
				<Button
					className="rounded-md"
					type="submit"
					disabled={disabled || pending}
				>
					Send invitation
				</Button>
			</form>
			{invitations.isPending && <p role="status">Loading invitations…</p>}
			{invitations.error && <p role="alert">{invitations.error.message}</p>}
			{send.error && <p role="alert">{send.error.message}</p>}
			{revoke.error && <p role="alert">{revoke.error.message}</p>}
			<ul>
				{invitations.data?.map((invite) => (
					<li
						key={invite.id}
						className="flex flex-wrap items-center gap-2 border-t border-border py-2"
					>
						<span className="min-w-48 flex-1">
							{invite.email} · {invite.status}
							{invite.deliveryFailed && " · Delivery failed"}
						</span>
						{invite.status === "pending" && (
							<Button
								variant="destructive"
								disabled={pending}
								onClick={() => revoke.mutate(invite.id)}
							>
								Revoke
							</Button>
						)}
						{invite.status !== "accepted" && (
							<Button
								variant="outline"
								disabled={disabled || pending}
								onClick={() => send.mutate(invite.email)}
							>
								Replace
							</Button>
						)}
					</li>
				))}
			</ul>
		</div>
	);
}
