import {
	keepPreviousData,
	useMutation,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";
import { Ban, Mail, Plus, RotateCcw } from "lucide-react";
import { useRef, useState } from "react";
import { OffsetPagination } from "@/components/shared/offset-pagination";
import { Badge, Button, Card } from "@/components/ui";
import { AccountAvatar } from "@/features/account/components/account-avatar";
import "@/features/courses/course-catalog.css";
import { api } from "@/lib/auth-client";
import { ManagerInvitations } from "../components/manager-invitations";
import { OrganizationFields } from "../forms/organization-fields";
import type { Org } from "../types/organizations-types";

type School = Org & {
	disabledAt: string | null;
	activeTeachers: number;
	activeStudents: number;
	managers: { id: string; name: string }[];
};
type SchoolPage = {
	items: School[];
	total: number;
	offset: number;
	limit: number;
};

export function PlatformOrganizationsPage() {
	const cache = useQueryClient();
	const [page, setPage] = useState({ offset: 0, limit: 10 });
	const createDialog = useRef<HTMLDialogElement>(null);
	const managerDialog = useRef<HTMLDialogElement>(null);
	const statusDialog = useRef<HTMLDialogElement>(null);
	const [selected, setSelected] = useState<School>();
	const [notice, setNotice] = useState("");
	const queryKey = ["platform-organizations"];
	const schools = useQuery({
		queryKey: [...queryKey, page],
		queryFn: () =>
			api<SchoolPage>(
				`organization/catalog?offset=${page.offset}&limit=${page.limit}`,
			),
		placeholderData: keepPreviousData,
	});
	const refresh = () => cache.invalidateQueries({ queryKey });
	const create = useMutation({
		mutationFn: (fields: FormData) =>
			api("organization", "POST", Object.fromEntries(fields)),
		onSuccess: async () => {
			createDialog.current?.close();
			setNotice("Organization created.");
			setPage((current) => ({ ...current, offset: 0 }));
			await refresh();
		},
	});
	const setStatus = useMutation({
		mutationFn: (school: School) =>
			api(`organization/${school.id}/status`, "PATCH", {
				disabled: !school.disabledAt,
			}),
		onSuccess: async (_, school) => {
			statusDialog.current?.close();
			setNotice(
				school.disabledAt
					? "Organization reactivated."
					: "Organization disabled.",
			);
			await refresh();
		},
	});
	const data = schools.data;

	return (
		<section aria-label="Organization administration">
			<div className="mb-4 flex justify-end">
				<Button
					onClick={() => {
						create.reset();
						const dialog = createDialog.current;
						dialog?.querySelector("form")?.reset();
						dialog?.showModal();
					}}
				>
					<Plus aria-hidden="true" /> Create organization
				</Button>
			</div>
			{notice && (
				<p className="mb-3 text-sm" role="status">
					{notice}
				</p>
			)}
			{schools.isPending && <p role="status">Loading organizations…</p>}
			{schools.isError && (
				<p role="alert">
					{schools.error.message}{" "}
					<Button onClick={() => schools.refetch()}>Retry</Button>
				</p>
			)}
			{data && data.total === 0 && <p>No organizations yet.</p>}
			{data && data.total > 0 && (
				<Card className="course-catalog gap-0 p-0">
					<div className="catalog-grid-scroll">
						<table
							className="course-table"
							aria-label="Organization list"
							aria-busy={schools.isPlaceholderData}
						>
							<thead>
								<tr>
									<th scope="col">Organization name</th>
									<th scope="col">Status</th>
									<th scope="col">Organization manager</th>
									<th scope="col">Active members</th>
									<th scope="col">Actions</th>
								</tr>
							</thead>
							<tbody>
								{data.items.map((school) => (
									<tr key={school.id}>
										<th scope="row">{school.name}</th>
										<td>
											<Badge
												variant={school.disabledAt ? "outline" : "secondary"}
											>
												{school.disabledAt ? "Disabled" : "Active"}
											</Badge>
										</td>
										<td>
											{school.managers.length > 0 ? (
												<ul className="grid gap-2">
													{school.managers.map((manager) => (
														<li
															key={manager.id}
															className="flex items-center gap-2"
														>
															<AccountAvatar name={manager.name} size="small" />
															<span>{manager.name}</span>
														</li>
													))}
												</ul>
											) : (
												<span className="text-muted-foreground">
													Unassigned
												</span>
											)}
										</td>
										<td>
											<span className="font-semibold">
												{school.activeTeachers +
													school.activeStudents +
													school.managers.length}
											</span>
											<span className="block text-muted-foreground">
												{school.activeTeachers} teachers,{" "}
												{school.activeStudents} students
											</span>
										</td>
										<td>
											<div className="flex flex-wrap gap-2">
												<Button
													variant="outline"
													aria-label={`Invite org manager for ${school.name}`}
													onClick={() => {
														setSelected(school);
														managerDialog.current?.showModal();
													}}
												>
													<Mail aria-hidden="true" /> Invite org manager
												</Button>
												<Button
													variant={
														school.disabledAt ? "outline" : "destructive"
													}
													aria-label={`${school.disabledAt ? "Reactivate organization" : "Disable organization"} ${school.name}`}
													onClick={() => {
														setSelected(school);
														setStatus.reset();
														statusDialog.current?.showModal();
													}}
												>
													{school.disabledAt ? (
														<RotateCcw aria-hidden="true" />
													) : (
														<Ban aria-hidden="true" />
													)}
													{school.disabledAt
														? "Reactivate organization"
														: "Disable organization"}
												</Button>
											</div>
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
					<OffsetPagination
						label="Organization pagination"
						offset={data.offset}
						limit={data.limit}
						total={data.total}
						visible={data.items.length}
						pending={schools.isPlaceholderData}
						onChange={setPage}
					/>
				</Card>
			)}
			<dialog
				ref={createDialog}
				className="class-dialog"
				aria-labelledby="create-organization-title"
			>
				<h2 id="create-organization-title">Create organization</h2>
				<form
					onSubmit={(event) => {
						event.preventDefault();
						create.mutate(new FormData(event.currentTarget));
					}}
				>
					<OrganizationFields />
					{create.error && <p role="alert">{create.error.message}</p>}
					<div className="class-dialog-actions">
						<Button
							variant="outline"
							type="button"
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
			<dialog
				ref={managerDialog}
				className="class-dialog"
				aria-labelledby="manager-invitations-title"
				style={{ width: "min(36rem, calc(100% - 2rem))" }}
				onClose={() => setSelected(undefined)}
			>
				<h2 id="manager-invitations-title">Invite org manager</h2>
				{selected && (
					<>
						<p>{selected.name}</p>
						<ManagerInvitations
							schoolId={selected.id}
							disabled={Boolean(selected.disabledAt)}
						/>
					</>
				)}
				<div className="class-dialog-actions">
					<Button
						variant="outline"
						onClick={() => managerDialog.current?.close()}
					>
						Close
					</Button>
				</div>
			</dialog>
			<dialog
				ref={statusDialog}
				className="class-dialog"
				aria-labelledby="organization-status-title"
			>
				<h2 id="organization-status-title">
					{selected?.disabledAt
						? "Reactivate organization"
						: "Disable organization"}{" "}
					{selected?.name}?
				</h2>
				<p>
					{selected?.disabledAt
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
						variant={selected?.disabledAt ? "default" : "destructive"}
						disabled={!selected || setStatus.isPending}
						onClick={() => selected && setStatus.mutate(selected)}
					>
						{selected?.disabledAt
							? "Reactivate organization"
							: "Disable organization"}
					</Button>
				</div>
			</dialog>
		</section>
	);
}
