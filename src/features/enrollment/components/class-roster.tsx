import { Shield, UserRound } from "lucide-react";
import { useId, useState } from "react";
import { ConfirmAction } from "@/components/shared/confirm-action";
import { EmptyState } from "@/components/shared/empty-state";
import {
	createOffsetPage,
	lastPageOffset,
} from "@/components/shared/offset-page";
import { OffsetPagination } from "@/components/shared/offset-pagination";
import {
	type CatalogSort,
	RecordActions,
	RecordHeader,
	RecordSort,
	RecordTable,
} from "@/components/shared/record-table";
import {
	RowCheckbox,
	SelectionSummary,
	useRowSelection,
} from "@/components/shared/row-selection";
import { Badge, Button, Input } from "@/components/ui";
import type { ClassRow } from "@/features/classes";
import { useMobileCatalog } from "@/hooks/use-mobile-catalog";

type Decision = "approve" | "deny" | "revoke";

export function ClassRoster({
	classroom,
	busy,
	decide,
}: {
	classroom: ClassRow;
	busy: boolean;
	decide: (id: string, action: Decision) => void;
}) {
	const searchId = useId();
	const mobile = useMobileCatalog();
	const [tab, setTab] = useState<"people" | "requests">("people");
	const [search, setSearch] = useState("");
	const [role, setRole] = useState("all");
	const [sort, setSort] = useState<CatalogSort>({
		key: "name",
		direction: "asc",
	});
	const [page, setPage] = useState(createOffsetPage());
	const requests = tab === "requests" && !classroom.archived;
	const rows = requests
		? (classroom.requests ?? []).map((person) => ({
				...person,
				role: "Student",
			}))
		: [
				...(classroom.teacherName
					? [
							{
								id: "teacher",
								displayName: classroom.teacherName,
								role: "Teacher",
							},
						]
					: []),
				...(classroom.roster ?? []).map((person) => ({
					...person,
					role: "Student",
				})),
			];
	const searchTerm = search.trim().toLowerCase();
	const filtered = rows.filter(
		(person) =>
			person.displayName.toLowerCase().includes(searchTerm) &&
			(requests || role === "all" || person.role === role),
	);
	const compare = (left: string, right: string) =>
		left.localeCompare(right) * (sort.direction === "asc" ? 1 : -1);
	filtered.sort(
		(left, right) =>
			(!requests && sort.key === "role" ? compare(left.role, right.role) : 0) ||
			compare(left.displayName, right.displayName),
	);
	function sortBy(key: string, direction?: CatalogSort["direction"]) {
		setSort({
			key,
			direction:
				direction ??
				(sort.key === key && sort.direction === "asc" ? "desc" : "asc"),
		});
		setPage({ ...page, offset: 0 });
	}
	const offset = Math.min(
		page.offset,
		lastPageOffset(filtered.length, page.limit),
	);
	const visible = filtered.slice(offset, offset + page.limit);
	const selection = useRowSelection(requests ? [] : visible);
	type Person = (typeof visible)[number];
	const checkbox = (person: Person) => (
		<RowCheckbox
			label={`Select ${person.displayName}`}
			checked={selection.has(person.id)}
			onChange={() => selection.toggle(person.id)}
		/>
	);
	const roleBadge = (person: Person) => (
		<Badge
			variant={person.role === "Teacher" || requests ? "secondary" : "outline"}
		>
			{requests ? "Pending" : person.role}
		</Badge>
	);
	const actions = (person: Person) => {
		if (classroom.archived || person.role !== "Student") return null;
		const label = requests ? "Deny enrollment" : "Revoke access";
		return (
			<ConfirmAction
				label={label}
				subject={person.displayName}
				description={
					requests
						? "This closes the pending enrollment request."
						: "This student will lose access to the class."
				}
				disabled={busy}
				onConfirm={() => decide(person.id, requests ? "deny" : "revoke")}
				renderTrigger={(open) => (
					<RecordActions
						label={person.displayName}
						disabled={busy}
						items={[
							...(requests
								? [
										{
											label: "Approve enrollment",
											action: () => decide(person.id, "approve"),
										},
									]
								: []),
							{ label, action: open, destructive: true },
						]}
					/>
				)}
			/>
		);
	};
	const listLabel = requests ? "Pending enrollment requests" : "Class members";
	return (
		<section
			className="class-detail-panel space-y-4"
			aria-label="Class students"
		>
			<fieldset>
				<legend className="sr-only">Student views</legend>
				<div className="class-roster-tabs">
					<Button
						variant={!requests ? "default" : "outline"}
						aria-pressed={!requests}
						onClick={() => {
							setTab("people");
							setSearch("");
							setPage({ ...page, offset: 0 });
						}}
					>
						People
					</Button>
					{!classroom.archived && (
						<Button
							variant={requests ? "default" : "outline"}
							aria-pressed={requests}
							onClick={() => {
								setTab("requests");
								setSearch("");
								setPage({ ...page, offset: 0 });
							}}
						>
							Requests ({classroom.requests?.length ?? 0})
						</Button>
					)}
				</div>
			</fieldset>
			<div className="flex flex-wrap items-end gap-3">
				<label htmlFor={searchId}>
					Search by name
					<Input
						id={searchId}
						type="search"
						value={search}
						onChange={(event) => {
							setSearch(event.target.value);
							setPage({ ...page, offset: 0 });
						}}
					/>
				</label>
				{!requests && (
					<label>
						Role
						<select
							value={role}
							onChange={(event) => {
								setRole(event.target.value);
								setPage({ ...page, offset: 0 });
							}}
						>
							<option value="all">All roles</option>
							<option>Teacher</option>
							<option>Student</option>
						</select>
					</label>
				)}
				{mobile && (
					<RecordSort
						sort={requests ? { ...sort, key: "name" } : sort}
						options={
							requests
								? [{ key: "name", label: "Name" }]
								: [
										{ key: "name", label: "Name" },
										{ key: "role", label: "Role" },
									]
						}
						onChange={sortBy}
					/>
				)}
			</div>
			{visible.length ? (
				<>
					{!requests && <SelectionSummary selection={selection} />}
					{mobile ? (
						<ul aria-label={listLabel} className="grid gap-3">
							{visible.map((person) => (
								<li
									key={person.id}
									className="record-card-header rounded-md border border-border bg-card p-3"
								>
									<div className="flex min-w-0 items-center gap-1">
										{!requests && checkbox(person)}
										<span className="min-w-0 font-semibold">
											{person.displayName}
										</span>
									</div>
									<div className="record-card-actions">
										{roleBadge(person)}
										{actions(person)}
									</div>
								</li>
							))}
						</ul>
					) : (
						<RecordTable aria-label={listLabel}>
							<thead>
								<tr>
									{!requests && (
										<th scope="col" className="w-16">
											<span className="sr-only">Selection</span>
										</th>
									)}
									<RecordHeader
										label="Name"
										icon={UserRound}
										sort="name"
										active={sort}
										onSort={sortBy}
									/>
									<RecordHeader
										label={requests ? "Status" : "Role"}
										icon={Shield}
										sort={requests ? undefined : "role"}
										active={sort}
										onSort={sortBy}
									/>
									{!classroom.archived && (
										<th scope="col" className="record-actions">
											<span className="sr-only">Actions</span>
										</th>
									)}
								</tr>
							</thead>
							<tbody>
								{visible.map((person) => (
									<tr
										key={person.id}
										data-selected={selection.has(person.id) || undefined}
									>
										{!requests && (
											<td className="row-selection-cell">{checkbox(person)}</td>
										)}
										<th scope="row">{person.displayName}</th>
										<td>{roleBadge(person)}</td>
										{!classroom.archived && (
											<td className="record-actions">{actions(person)}</td>
										)}
									</tr>
								))}
							</tbody>
						</RecordTable>
					)}
					<OffsetPagination
						label="Roster pagination"
						offset={offset}
						limit={page.limit}
						total={filtered.length}
						visible={visible.length}
						pending={false}
						onChange={setPage}
					/>
				</>
			) : (
				<EmptyState
					title={
						searchTerm || (!requests && role !== "all")
							? "No matching people."
							: requests
								? "No pending requests."
								: "No class members to display."
					}
					description={
						searchTerm || (!requests && role !== "all")
							? "Try a different name or role."
							: requests
								? "New enrollment requests will appear here."
								: undefined
					}
				/>
			)}
		</section>
	);
}
