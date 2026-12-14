import { useState } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { ListFilters } from "@/components/shared/list-filters";
import { LoadError, LoadingState } from "@/components/shared/loading";
import { OffsetPagination } from "@/components/shared/offset-pagination";
import { RecordDate } from "@/components/shared/record-table";
import { Button } from "@/components/ui";
import { usePagedRows } from "@/hooks/use-offset-page";
import { useTeacherSchoolRequest } from "../hooks/use-organization-admin";

export function TeacherSchoolRequest({ signOut }: { signOut: () => void }) {
	const { schools, requests, send, refresh } = useTeacherSchoolRequest();
	const [filters, setFilters] = useState<Record<string, string>>({});
	const term = filters.search?.toLowerCase() ?? "";
	const matching = requests.data?.filter(
		(request) =>
			(!filters.status || filters.status === request.status) &&
			request.name.toLowerCase().includes(term),
	);
	const { items, resetPage, pagination, showPagination } =
		usePagedRows(matching);
	return (
		<section className="workspace">
			<h1>Join a School</h1>
			<p>Your organization moderator will review your request.</p>
			{schools.isPending && (
				<LoadingState layout="organization-form" message="Loading schools..." />
			)}
			{schools.data?.length === 0 && (
				<EmptyState title="No schools available." />
			)}
			{Boolean(schools.data?.length) && (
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
			)}
			{schools.error && (
				<LoadError
					message={schools.error.message}
					onRetry={() => void schools.refetch()}
				/>
			)}
			{requests.error && (
				<LoadError
					message={requests.error.message}
					onRetry={() => void requests.refetch()}
				/>
			)}
			<h2>My Join Requests</h2>
			<ListFilters
				label="Search my requests"
				filters={filters}
				options={[
					{
						name: "status",
						label: "Status",
						values: ["pending", "approved", "declined"],
					},
				]}
				onChange={(name, value) => {
					resetPage();
					setFilters((current) => ({ ...current, [name]: value }));
				}}
			/>
			{requests.isPending && (
				<LoadingState layout="list" message="Loading your requests…" />
			)}
			{matching?.length === 0 && <EmptyState title="No matching requests." />}
			<ul>
				{items.map((request) => (
					<li key={request.organizationId}>
						{request.name} · {request.status} ·{" "}
						<RecordDate value={request.requestedAt} />
					</li>
				))}
			</ul>
			{showPagination && (
				<OffsetPagination label="Join request pagination" {...pagination} />
			)}
			<Button onClick={() => refresh()}>Refresh access</Button>
			<Button onClick={signOut}>Sign out</Button>
		</section>
	);
}
