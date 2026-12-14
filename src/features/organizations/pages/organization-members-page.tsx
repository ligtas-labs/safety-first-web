import { Mail } from "lucide-react";
import { useRef, useState } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { LoadError, LoadingState } from "@/components/shared/loading";
import { OffsetPagination } from "@/components/shared/offset-pagination";
import { RecordSort } from "@/components/shared/record-table";
import {
	ResponsiveDialog,
	type ResponsiveDialogHandle,
} from "@/components/shared/responsive-dialog";
import { Button, Card, Input } from "@/components/ui";
import { fieldLength } from "@/lib/forms/field-lengths";
import "@/features/courses/course-catalog.css";
import { ListFilters } from "@/components/shared/list-filters";
import { SchoolMembersTable } from "../components/school-members-table";
import {
	BulkTeacherCoursesDialog,
	TeacherCoursesDialog,
} from "../components/teacher-courses-dialog";
import {
	type Member,
	useSchoolMemberChanges,
	useSchoolMembers,
} from "../hooks/use-organization-admin";

export function OrganizationMembersPage() {
	const [selected, setSelected] = useState<Member>();
	const [bulkCourseTeachers, setBulkCourseTeachers] = useState<Member[]>();
	const [courseTeacher, setCourseTeacher] = useState<Member>();
	const inviteDialog = useRef<ResponsiveDialogHandle>(null);
	const accessDialog = useRef<HTMLDialogElement>(null);
	const {
		query: members,
		setPage,
		filters,
		setFilter,
		sort,
		sortBy,
	} = useSchoolMembers();
	const { invite, update, bulkUpdate } = useSchoolMemberChanges();
	const data = members.data;

	return (
		<section
			className="course-catalog-page"
			aria-label="School user management"
		>
			<ListFilters
				label="Search by name or email"
				filters={filters}
				options={[
					{
						name: "role",
						label: "Role",
						values: ["teacher", "student"],
					},
					{ name: "status", label: "Status", values: ["active", "inactive"] },
				]}
				onChange={setFilter}
				mobileSort={
					<RecordSort
						sort={sort}
						onChange={sortBy}
						options={[
							{ key: "name", label: "Name" },
							{ key: "joined", label: "Joined On" },
						]}
					/>
				}
				action={
					<Button
						aria-label="Invite teacher"
						onClick={() => {
							invite.reset();
							inviteDialog.current?.element?.querySelector("form")?.reset();
							inviteDialog.current?.showModal();
						}}
					>
						<Mail aria-hidden="true" />
						<span className="hidden sm:inline">Invite teacher</span>
					</Button>
				}
			/>
			{members.isPending && (
				<LoadingState
					layout="member-records"
					message="Loading school members…"
				/>
			)}
			{members.isError && (
				<LoadError
					message={members.error.message}
					onRetry={() => void members.refetch()}
				/>
			)}
			{data?.total === 0 && <EmptyState title="No matching school members." />}
			{data && data.total > 0 && (
				<Card className="course-catalog gap-0 p-0">
					<SchoolMembersTable
						members={data.items}
						sort={sort}
						onSort={sortBy}
						pending={
							members.isPlaceholderData ||
							bulkUpdate.isPending ||
							update.isPending
						}
						onBulkStatus={async (userIds, disabled) => {
							try {
								await bulkUpdate.mutateAsync({ userIds, disabled });
								return true;
							} catch {
								return false;
							}
						}}
						onAssignCourses={setCourseTeacher}
						onBulkAssignCourses={setBulkCourseTeachers}
						onSelect={(member) => {
							update.reset();
							setSelected(member);
							accessDialog.current?.showModal();
						}}
					/>

					<OffsetPagination
						label="Member pagination"
						offset={data.offset}
						limit={data.limit}
						total={data.total}
						visible={data.items.length}
						pending={members.isPlaceholderData}
						onChange={setPage}
					/>
				</Card>
			)}
			{bulkCourseTeachers && (
				<BulkTeacherCoursesDialog
					teachers={bulkCourseTeachers}
					onClose={() => setBulkCourseTeachers(undefined)}
				/>
			)}
			{courseTeacher && (
				<TeacherCoursesDialog
					key={courseTeacher.id}
					teacher={courseTeacher}
					onClose={() => setCourseTeacher(undefined)}
				/>
			)}
			<ResponsiveDialog
				ref={inviteDialog}
				aria-labelledby="invite-school-teacher"
			>
				<h2 id="invite-school-teacher">Invite Teacher</h2>
				<form
					onSubmit={(event) => {
						event.preventDefault();
						const email = new FormData(event.currentTarget).get("email");
						if (typeof email === "string")
							invite.mutate(email, {
								onSuccess: () => inviteDialog.current?.close(),
							});
					}}
				>
					<label htmlFor="school-teacher-email">Teacher email</label>
					<Input
						id="school-teacher-email"
						type="email"
						name="email"
						required
						maxLength={fieldLength.email}
					/>

					<div className="class-dialog-actions">
						<Button
							type="button"
							variant="outline"
							onClick={() => inviteDialog.current?.close()}
						>
							Cancel
						</Button>
						<Button type="submit" disabled={invite.isPending}>
							Send invitation
						</Button>
					</div>
				</form>
			</ResponsiveDialog>
			<dialog
				ref={accessDialog}
				className="class-dialog"
				aria-labelledby="school-member-access"
			>
				<h2 id="school-member-access">
					{selected?.suspended ? "Restore" : "Deactivate"} School Access?
				</h2>
				{selected && <p>{selected.displayName}</p>}

				<div className="class-dialog-actions">
					<Button
						variant="outline"
						onClick={() => accessDialog.current?.close()}
					>
						Cancel
					</Button>
					<Button
						variant={selected?.suspended ? "default" : "destructive"}
						onClick={() =>
							selected &&
							update.mutate(selected, {
								onSuccess: () => accessDialog.current?.close(),
							})
						}
						disabled={!selected || update.isPending}
					>
						{selected?.suspended ? "Restore access" : "Deactivate access"}
					</Button>
				</div>
			</dialog>
		</section>
	);
}
