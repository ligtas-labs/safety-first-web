import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui";
import { api } from "@/lib/auth-client";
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
		queryFn: () => api<Org[]>("organization"),
	});
	const create = useMutation({
		mutationFn: (fields: FormData) =>
			api("organization", "POST", Object.fromEntries(fields)),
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
			<ul>
				{schools.data?.map((school) => (
					<li key={school.id}>
						<h2>{school.name}</h2>
						<p>{school.description}</p>
					</li>
				))}
			</ul>
		</main>
	);
}
