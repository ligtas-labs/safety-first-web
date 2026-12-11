import { ArrowRight, Inbox, Mail, Users } from "lucide-react";
import { LoadError, LoadingState } from "@/components/shared/loading";
import { Button, Card } from "@/components/ui";
import { navigate } from "@/lib/client-navigation";
import { useSchoolActivity } from "../hooks/use-organization-admin";

export function OrganizationActivity({ name }: { name?: string }) {
	const activity = useSchoolActivity();
	const data = activity.data;
	return (
		<section aria-labelledby="organization-activity-heading">
			<div className="flex flex-wrap items-center justify-between gap-2">
				<h2 id="organization-activity-heading" className="font-semibold">
					{name ? `${name} Activity` : "School Activity"}
				</h2>
				<Button variant="outline" onClick={() => navigate("/courses")}>
					Course catalog
				</Button>
			</div>
			{activity.isPending && (
				<LoadingState layout="activity" message="Loading school activity…" />
			)}
			{activity.isError && (
				<LoadError
					message={activity.error.message}
					onRetry={() => void activity.refetch()}
				/>
			)}
			{data && (
				<div className="grid gap-3 sm:grid-cols-3">
					<Card className="gap-2 px-4">
						<Inbox size={18} aria-hidden="true" />
						<p className="text-xl font-semibold">{data.pendingRequests}</p>
						<p>Teacher requests awaiting review</p>
						<Button
							variant="link"
							className="self-start px-0"
							onClick={() => navigate("/organization/requests")}
						>
							Review requests <ArrowRight aria-hidden="true" />
						</Button>
					</Card>
					<Card className="gap-2 px-4">
						<Mail size={18} aria-hidden="true" />
						<p className="text-xl font-semibold">{data.pendingInvitations}</p>
						<p>Teacher invitations awaiting acceptance</p>
					</Card>
					<Card className="gap-2 px-4">
						<Users size={18} aria-hidden="true" />
						<p className="text-xl font-semibold">
							{data.activeTeachers + data.activeStudents}
						</p>
						<p>Active teachers and students</p>
						<Button
							variant="link"
							className="self-start px-0"
							onClick={() => navigate("/organization/users")}
						>
							User Management <ArrowRight aria-hidden="true" />
						</Button>
					</Card>
				</div>
			)}
		</section>
	);
}
