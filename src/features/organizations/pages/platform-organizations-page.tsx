import { Plus } from "lucide-react";
import { useRef, useState } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { ListFilters } from "@/components/shared/list-filters";
import { LoadError, LoadingState } from "@/components/shared/loading";
import { OffsetPagination } from "@/components/shared/offset-pagination";
import { RecordSort } from "@/components/shared/record-table";
import { Button, Card } from "@/components/ui";
import { ManagerInvitationDialog } from "../components/manager-invitations";
import { PlatformOrganizationsTable } from "../components/platform-organizations-table";
import { OrganizationFields } from "../forms/organization-fields";
import {
	type School,
	useSchoolChanges,
	useSchools,
} from "../hooks/use-organization-admin";
import "@/features/courses/course-catalog.css";

export function PlatformOrganizationsPage() {
	const createDialog = useRef<HTMLDialogElement>(null);
	const managerDialog = useRef<HTMLDialogElement>(null);
	const statusDialog = useRef<HTMLDialogElement>(null);
	const [inviteSchool, setInviteSchool] = useState<School>();
	const [statusSchool, setStatusSchool] = useState<School>();
	const { query, setPage, filters, setFilter, sort, sortBy } = useSchools();
	const { create, setStatus } = useSchoolChanges();
	const data = query.data;
	const statusAction = statusSchool?.disabledAt
		? "Reactivate organization"
		: "Disable organization";

	return (
		<section
			className="course-catalog-page"
			aria-label="Organization administration"
		>
			<ListFilters
				label="Search organizations"
				filters={filters}
				options={[
					{ name: "status", label: "Status", values: ["active", "disabled"] },
				]}
				onChange={setFilter}
				mobileSort={
					<RecordSort
						sort={sort}
						onChange={sortBy}
						options={[
							{ key: "name", label: "Name" },
							{ key: "created", label: "Created On" },
							{ key: "status", label: "Status" },
						]}
					/>
				}
				action={
					<Button
						aria-label="Create organization"
						onClick={() => {
							create.reset();
							createDialog.current?.querySelector("form")?.reset();
							createDialog.current?.showModal();
						}}
					>
						<Plus aria-hidden="true" />
						<span className="hidden sm:inline">Create organization</span>
					</Button>
				}
			/>
			{query.isPending && (
				<LoadingState layout="table" message="Loading organizations…" />
			)}
			{query.isError && (
				<LoadError
					message={query.error.message}
					onRetry={() => void query.refetch()}
				/>
			)}
			{data?.total === 0 && <EmptyState title="No matching organizations." />}
			{data && data.total > 0 && (
				<Card className="course-catalog gap-0 p-0">
					<PlatformOrganizationsTable
						schools={data.items}
						sort={sort}
						onSort={sortBy}
						pending={query.isPlaceholderData}
						onInvite={(school) => {
							setInviteSchool(school);
							managerDialog.current?.showModal();
						}}
						onStatus={(school) => {
							setStatus.reset();
							setStatusSchool(school);
							statusDialog.current?.showModal();
						}}
					/>
					<OffsetPagination
						label="Organization pagination"
						offset={data.offset}
						limit={data.limit}
						total={data.total}
						visible={data.items.length}
						pending={query.isPlaceholderData}
						onChange={setPage}
					/>
				</Card>
			)}
			<dialog
				ref={createDialog}
				className="class-dialog creation-dialog"
				aria-labelledby="create-organization-title"
			>
				<h2 id="create-organization-title">Create Organization</h2>
				<form
					onSubmit={(event) => {
						event.preventDefault();
						create.mutate(new FormData(event.currentTarget), {
							onSuccess: () => createDialog.current?.close(),
						});
					}}
				>
					<OrganizationFields />
					{create.error && <p role="alert">{create.error.message}</p>}
					<div className="class-dialog-actions">
						<Button
							type="button"
							variant="outline"
							onClick={() => createDialog.current?.close()}
						>
							Cancel
						</Button>
						<Button type="submit" disabled={create.isPending}>
							Create organization
						</Button>
					</div>
				</form>
			</dialog>
			<ManagerInvitationDialog
				dialog={managerDialog}
				schoolId={inviteSchool?.id}
				schoolName={inviteSchool?.name}
				onClose={() => setInviteSchool(undefined)}
			/>
			<dialog
				ref={statusDialog}
				className="class-dialog"
				aria-labelledby="organization-status-title"
			>
				<h2 id="organization-status-title">
					{statusSchool?.disabledAt
						? "Reactivate Organization"
						: "Disable Organization"}{" "}
					{statusSchool?.name}?
				</h2>
				<p>
					{statusSchool?.disabledAt
						? "Staff and students can access this organization again."
						: "Staff and students will lose online access to this organization."}
				</p>
				{setStatus.error && <p role="alert">{setStatus.error.message}</p>}
				<div className="class-dialog-actions">
					<Button
						variant="outline"
						onClick={() => statusDialog.current?.close()}
					>
						Cancel
					</Button>
					<Button
						variant={statusSchool?.disabledAt ? "default" : "destructive"}
						disabled={!statusSchool || setStatus.isPending}
						onClick={() =>
							statusSchool &&
							setStatus.mutate(statusSchool, {
								onSuccess: () => statusDialog.current?.close(),
							})
						}
					>
						{statusAction}
					</Button>
				</div>
			</dialog>
		</section>
	);
}
