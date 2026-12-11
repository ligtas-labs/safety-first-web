import { useRef, useState } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { ListFilters } from "@/components/shared/list-filters";
import { LoadError, LoadingState } from "@/components/shared/loading";
import { RecordDate } from "@/components/shared/record-table";
import { Badge, Button, Card } from "@/components/ui";
import { AccountAvatar } from "@/features/account/components/account-avatar";
import {
	useTeacherRequestDecision,
	useTeacherRequests,
} from "../hooks/use-organization-admin";

export function TeacherAccess() {
	const requests = useTeacherRequests();
	const decision = useTeacherRequestDecision();
	const [filters, setFilters] = useState<Record<string, string>>({});
	const [selectedId, setSelectedId] = useState<string>();
	const details = useRef<HTMLElement>(null);
	const term = filters.search?.toLowerCase() ?? "";
	const items = requests.data?.filter(
		(item) =>
			(!filters.status || item.status === filters.status) &&
			`${item.displayName} ${item.email}`.toLowerCase().includes(term),
	);
	const selected =
		items?.find((item) => item.userId === selectedId) ?? items?.[0];

	return (
		<section aria-labelledby="teacher-requests-heading" id="teacher-requests">
			<h2 id="teacher-requests-heading" className="mb-3 font-semibold">
				Teacher Join Requests
			</h2>
			<ListFilters
				label="Search teacher requests"
				filters={filters}
				options={[
					{
						name: "status",
						label: "Status",
						values: ["pending", "approved", "declined"],
					},
				]}
				onChange={(name, value) =>
					setFilters((previous) => ({ ...previous, [name]: value }))
				}
			/>
			{requests.isPending && (
				<LoadingState layout="table" message="Loading teacher requests…" />
			)}
			{requests.isError && (
				<LoadError
					message={requests.error.message}
					onRetry={() => void requests.refetch()}
				/>
			)}
			{items?.length === 0 && (
				<EmptyState title="No matching teacher requests." />
			)}
			{selected && (
				<Card className="grid gap-0 p-0 md:grid-cols-[minmax(15rem,0.85fr)_minmax(0,1.4fr)]">
					<ul
						aria-label="Teacher join request inbox"
						className="divide-y divide-border border-b border-border md:border-r md:border-b-0"
					>
						{items?.map((request) => (
							<li key={request.userId}>
								<button
									type="button"
									aria-pressed={request.userId === selected.userId}
									className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring aria-pressed:bg-muted"
									onClick={() => {
										setSelectedId(request.userId);
										if (window.matchMedia?.("(width < 48rem)").matches)
											details.current?.focus();
									}}
								>
									<span className="min-w-0 flex-1">
										<span className="block font-semibold">
											{request.displayName}
										</span>
										<span className="block break-all text-muted-foreground">
											{request.email}
										</span>
										<span className="block text-muted-foreground">
											<RecordDate value={request.requestedAt} />
										</span>
									</span>
									<Badge variant="outline" className="capitalize">
										{request.status}
									</Badge>
								</button>
							</li>
						))}
					</ul>
					<section
						ref={details}
						tabIndex={-1}
						aria-label="Teacher request details"
						className="!m-0 grid content-start gap-4 p-5"
					>
						<div className="flex items-center gap-3">
							<AccountAvatar name={selected.displayName} size="small" />
							<div className="min-w-0">
								<h3 className="text-base font-semibold">
									{selected.displayName}
								</h3>
								<p className="break-all text-muted-foreground">
									{selected.email}
								</p>
							</div>
						</div>
						<dl className="grid gap-2 sm:grid-cols-2">
							<div>
								<dt className="text-muted-foreground">Requested role</dt>
								<dd>
									<Badge variant="secondary">Teacher</Badge>
								</dd>
							</div>
							<div>
								<dt className="text-muted-foreground">Requested On</dt>
								<dd>
									<RecordDate value={selected.requestedAt} />
								</dd>
							</div>
							<div>
								<dt className="text-muted-foreground">Status</dt>
								<dd className="capitalize">{selected.status}</dd>
							</div>
						</dl>
						{selected.status === "pending" && (
							<div className="flex flex-wrap gap-2">
								<Button
									variant="outline"
									disabled={decision.isPending}
									onClick={() =>
										decision.mutate({ id: selected.userId, approved: false })
									}
								>
									Decline
								</Button>
								<Button
									disabled={decision.isPending}
									onClick={() =>
										decision.mutate({ id: selected.userId, approved: true })
									}
								>
									Approve teacher
								</Button>
							</div>
						)}
					</section>
				</Card>
			)}
		</section>
	);
}
