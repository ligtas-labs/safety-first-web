import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui";
import { api } from "@/lib/auth-client";
import { ManagerInvitations } from "../components/manager-invitations";
import { OrganizationFields } from "../forms/organization-fields";
import type { Org } from "../types/organizations-types";

export function PlatformOrganizationsPage({
	signOut,
}: {
	signOut: () => void;
}) {
	const cache = useQueryClient();
	const queryKey = ["platform-organizations"];
	const schools = useQuery({
		queryKey,
		queryFn: () => api<(Org & { disabledAt: string | null })[]>("organization"),
	});
	const create = useMutation({
		mutationFn: (fields: FormData) =>
			api("organization", "POST", Object.fromEntries(fields)),
		onSuccess: () => cache.invalidateQueries({ queryKey }),
	});

	const setStatus = useMutation({
		mutationFn: ({ id, disabled }: { id: string; disabled: boolean }) =>
			api(`organization/${id}/status`, "PATCH", { disabled }),
		onSuccess: () => cache.invalidateQueries({ queryKey }),
	});

	return (
		<main className="workspace">
			<header className="workspace-heading">
				<h1>Organizations</h1>
				<Button onClick={signOut}>Sign out</Button>
			</header>
			<form
				onSubmit={(event) => {
					event.preventDefault();
					create.mutate(new FormData(event.currentTarget));
				}}
			>
				<OrganizationFields />
				<Button type="submit" disabled={create.isPending}>
					Create organization
				</Button>
				{create.isError && <p role="alert">{create.error.message}</p>}
				{create.isSuccess && <p role="status">Organization created.</p>}
			</form>
			{schools.isPending && <p role="status">Loading organizations…</p>}
			{schools.isError && <p role="alert">{schools.error.message}</p>}
			{schools.data?.length === 0 && <p>No organizations yet.</p>}
			{setStatus.isError && <p role="alert">{setStatus.error.message}</p>}
			<ul>
				{schools.data?.map((school) => (
					<li key={school.id}>
						<h2>{school.name}</h2>
						<p>{school.description}</p>
						<p>{school.disabledAt ? "Disabled" : "Active"}</p>
						<Button
							disabled={setStatus.isPending}
							onClick={() => {
								const disabled = !school.disabledAt;
								if (
									disabled &&
									!window.confirm(
										`Disable ${school.name}? Staff and students will lose online school access.`,
									)
								)
									return;
								setStatus.mutate({ id: school.id, disabled });
							}}
						>
							{school.disabledAt ? "Reactivate" : "Disable"}
						</Button>
						<ManagerInvitations
							schoolId={school.id}
							disabled={Boolean(school.disabledAt)}
						/>
					</li>
				))}
			</ul>
		</main>
	);
}
