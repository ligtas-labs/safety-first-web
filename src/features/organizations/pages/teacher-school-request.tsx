import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui";
import { api } from "@/lib/auth-client";
import type { Org } from "../types/organizations-types";

type JoinRequest = { organizationId: string; name: string; status: string };

export function TeacherSchoolRequest({ signOut }: { signOut: () => void }) {
	const cache = useQueryClient();
	const queryKey = ["my-teacher-requests"];
	const schools = useQuery({
		queryKey: ["organizations"],
		queryFn: () => api<Org[]>("account/organizations"),
	});
	const requests = useQuery({
		queryKey,
		queryFn: () => api<JoinRequest[]>("organization/teacher-requests/mine"),
	});
	const send = useMutation({
		mutationFn: (organizationId: string) =>
			api("organization/teacher-requests", "POST", { organizationId }),
		onSuccess: () =>
			Promise.all([
				cache.invalidateQueries({ queryKey }),
				cache.invalidateQueries({ queryKey: ["account"] }),
			]),
	});
	return (
		<section className="workspace">
			<h1>Join a school</h1>
			<p>Your organization manager will review your request.</p>
			<form
				onSubmit={(event) => {
					event.preventDefault();
					const organizationId = new FormData(event.currentTarget).get(
						"organizationId",
					);
					if (typeof organizationId === "string" && organizationId)
						send.mutate(organizationId);
				}}
			>
				<label htmlFor="teacher-school">School</label>
				<select
					id="teacher-school"
					name="organizationId"
					defaultValue=""
					required
				>
					<option value="" disabled>
						Select a school
					</option>
					{schools.data?.map((school) => (
						<option key={school.id} value={school.id}>
							{school.name}
						</option>
					))}
				</select>
				<Button
					type="submit"
					disabled={send.isPending || !schools.data?.length}
				>
					Request access
				</Button>
			</form>
			{schools.error && <p role="alert">{schools.error.message}</p>}
			{requests.error && <p role="alert">{requests.error.message}</p>}
			{send.error && <p role="alert">{send.error.message}</p>}
			<ul>
				{requests.data?.map((request) => (
					<li key={request.organizationId}>
						{request.name} · {request.status}
					</li>
				))}
			</ul>
			<Button
				onClick={() => cache.invalidateQueries({ queryKey: ["account"] })}
			>
				Refresh access
			</Button>
			<Button onClick={signOut}>Sign out</Button>
		</section>
	);
}
