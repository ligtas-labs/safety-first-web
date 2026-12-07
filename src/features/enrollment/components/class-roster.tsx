import { useId, useState } from "react";
import { ConfirmAction } from "@/components/shared/confirm-action";
import { EmptyState } from "@/components/shared/empty-state";
import { OffsetPagination } from "@/components/shared/offset-pagination";
import { Button, Input } from "@/components/ui";
import type { ClassRow } from "@/features/classes/types/classes-types";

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
	const [tab, setTab] = useState<"people" | "requests">("people");
	const [search, setSearch] = useState("");
	const [role, setRole] = useState("all");
	const [page, setPage] = useState({ offset: 0, limit: 10 });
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
	const offset = Math.min(
		page.offset,
		Math.max(0, Math.ceil(filtered.length / page.limit) - 1) * page.limit,
	);
	const visible = filtered.slice(offset, offset + page.limit);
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
			</div>
			{visible.length ? (
				<>
					<div className="overflow-x-auto">
						<table
							className="w-full border-collapse text-left text-sm"
							aria-label={
								requests ? "Pending enrollment requests" : "Class members"
							}
						>
							<thead className="bg-muted">
								<tr>
									<th scope="col" className="p-3">
										Name
									</th>
									<th scope="col" className="p-3">
										{requests ? "Status" : "Role"}
									</th>
									{!classroom.archived && (
										<th scope="col" className="p-3">
											Actions
										</th>
									)}
								</tr>
							</thead>
							<tbody>
								{visible.map((person) => (
									<tr className="border-b hover:bg-muted/50" key={person.id}>
										<th scope="row" className="break-words p-3 font-medium">
											{person.displayName}
										</th>
										<td className="p-3">
											{requests ? "Pending" : person.role}
										</td>
										{!classroom.archived && (
											<td className="p-3">
												<div className="flex flex-wrap gap-2">
													{requests ? (
														<>
															<Button
																size="sm"
																disabled={busy}
																aria-label={`Approve enrollment for ${person.displayName}`}
																onClick={() => decide(person.id, "approve")}
															>
																Approve
															</Button>
															<ConfirmAction
																label="Deny enrollment"
																subject={person.displayName}
																description="This closes the pending enrollment request."
																disabled={busy}
																onConfirm={() => decide(person.id, "deny")}
															/>
														</>
													) : (
														person.role === "Student" && (
															<ConfirmAction
																label="Revoke access"
																subject={person.displayName}
																description="This student will lose access to the class."
																disabled={busy}
																onConfirm={() => decide(person.id, "revoke")}
															/>
														)
													)}
												</div>
											</td>
										)}
									</tr>
								))}
							</tbody>
						</table>
					</div>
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
