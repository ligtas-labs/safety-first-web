import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui";
import { api } from "@/lib/auth-client";

type Request = {
	userId: string;
	displayName: string;
	email: string;
	status: string;
};

export function TeacherAccess() {
	const cache = useQueryClient();
	const queryKey = ["teacher-requests"];
	const requests = useQuery({
		queryKey,
		queryFn: () => api<Request[]>("organization/teacher-requests"),
	});
	const update = useMutation({
		mutationFn: ({ path, body }: { path: string; body: object }) =>
			api(path, "PATCH", body),
		onSettled: () =>
			Promise.all([
				cache.invalidateQueries({ queryKey }),
				cache.invalidateQueries({ queryKey: ["organization-members"] }),
			]),
	});
	return (
		<section>
			<h2>Teacher join requests</h2>
			{requests.isPending && <p role="status">Loading requests…</p>}
			{requests.error && <p role="alert">{requests.error.message}</p>}
			{update.error && <p role="alert">{update.error.message}</p>}
			{requests.data?.length === 0 && <p>No teacher requests yet.</p>}
			<ul>
				{requests.data?.map((request) => (
					<li key={request.userId}>
						{request.displayName} ({request.email}) · {request.status}
						{request.status === "pending" &&
							[true, false].map((approved) => (
								<Button
									key={String(approved)}
									disabled={update.isPending}
									onClick={() =>
										update.mutate({
											path: `organization/teacher-requests/${request.userId}`,
											body: { approved },
										})
									}
								>
									{approved ? "Approve" : "Decline"}
								</Button>
							))}
					</li>
				))}
			</ul>
		</section>
	);
}
