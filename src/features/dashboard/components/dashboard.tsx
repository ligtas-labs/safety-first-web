import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, X } from "lucide-react";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { LoadingState } from "@/components/shared/loading";
import { Badge, Button, Input } from "@/components/ui";
import {
	DashboardLayout,
	studentPages,
	teacherPages,
} from "@/layouts/DashboardLayout";
import { ApiError, api, auth } from "@/lib/auth-client";
import { navigate, usePathname } from "@/lib/client-navigation";
import { requestedTeacherSignup } from "@/lib/signup-intent";
import { AccountMenu } from "./account-menu";
import { ClassCard } from "./class-card";
import { formatClassDates } from "./class-dates";
import { OrganizationDirectory } from "./organization-directory";

type Org = { id: string; name: string; description: string };
type Account = {
	status: string;
	id?: string;
	role?: "student" | "teacher";
	displayName?: string;
	email?: string;
	organization?: { name: string; isManager: boolean };
};
type Person = { id: string; displayName: string; role: string };
export type ClassRow = {
	joinCode?: string | null;
	teacherName?: string;
	id: string;
	name: string;
	term: string;
	startsOn?: string;
	endsOn?: string;
	status?: string;
	requests?: { id: string; displayName: string }[];
};
type Directory = {
	organization: { name: string; description: string };
	people: Person[];
	classes: {
		id: string;
		name: string;
		teacherName: string;
		roster: Person[];
	}[];
};
function formValues(e: FormEvent<HTMLFormElement>) {
	e.preventDefault();
	return Object.fromEntries(new FormData(e.currentTarget));
}
function classDateRange(
	startsOn: FormDataEntryValue,
	endsOn: FormDataEntryValue,
) {
	// Keep the term label for API versions that predate structured dates.
	return { startsOn, endsOn, term: `${startsOn} to ${endsOn}` };
}

function ClassDateFields({
	prefix,
	classroom,
}: {
	prefix: string;
	classroom?: ClassRow;
}) {
	return (
		<div className="class-schedule-fields">
			<label htmlFor={`${prefix}-start`}>
				Start date
				<Input
					id={`${prefix}-start`}
					name="startsOn"
					type="date"
					defaultValue={classroom?.startsOn}
					required={!classroom || Boolean(classroom.startsOn)}
				/>
			</label>
			<label htmlFor={`${prefix}-end`}>
				End date
				<Input
					id={`${prefix}-end`}
					name="endsOn"
					type="date"
					defaultValue={classroom?.endsOn}
					required={!classroom || Boolean(classroom.endsOn)}
				/>
			</label>
		</div>
	);
}
function detailsFields(org?: { name: string; description: string }) {
	return (
		<>
			<label htmlFor="dashboard-field-1">
				Organization name
				<Input
					id="dashboard-field-1"
					required
					name="name"
					maxLength={160}
					defaultValue={org?.name}
				/>
			</label>
			<label>
				Description
				<textarea
					required
					name="description"
					maxLength={2000}
					defaultValue={org?.description}
				/>
			</label>
		</>
	);
}
export function Dashboard({ name, email }: { name: string; email?: string }) {
	const cache = useQueryClient();
	const path = usePathname();
	const accountSettings = path === "/account/settings";
	const organizationSettings = path === "/organization/settings";
	const classList = path === "/classes";
	const [classesOpen, setClassesOpen] = useState(false);
	const showClasses = classesOpen || classList;

	const overview = [
		"/dashboard",

		"/",
		"/sign-in",
		"/sign-up",
		"/invite",
	].includes(path);
	const detail = path.startsWith("/classes/");
	const classDialog = useRef<HTMLDialogElement>(null);

	const studentsPage = path === "/students";
	const [message, setMessage] = useState("");
	const [createClassError, setCreateClassError] = useState("");
	const [editClassError, setEditClassError] = useState("");
	const [busy, setBusy] = useState(false);
	const [archiveCandidate, setArchiveCandidate] = useState<string>();
	const [locked, setLocked] = useState(false);
	const [invite] = useState(() =>
		location.pathname === "/invite"
			? new URLSearchParams(location.hash.slice(1)).get("token")
			: null,
	);
	const account = useQuery({
		queryKey: ["account"],
		queryFn: () => api<Account>("account"),
		enabled: !locked,
	});
	const user = account.data;
	const active = user?.status === "active";
	const teacher = user?.role === "teacher";
	const isManager = !!user?.organization?.isManager;
	const organizations = useQuery({
		queryKey: ["organizations"],
		queryFn: () => api<Org[]>("account/organizations"),
		enabled: !!user && !active && !teacher && !locked,
	});
	const classes = useQuery({
		queryKey: ["classes"],
		queryFn: () => api<ClassRow[]>("classes"),
		enabled:
			active &&
			(detail || showClasses || overview || (studentsPage && teacher)) &&
			!locked,
	});
	const directory = useQuery({
		queryKey: ["directory"],
		queryFn: () => api<Directory>("organization/directory"),
		enabled:
			teacher && (organizationSettings || studentsPage) && isManager && !locked,
	});
	const errors = [
		account.error,
		organizations.isEnabled ? organizations.error : null,
		classes.isEnabled ? classes.error : null,
		directory.isEnabled ? directory.error : null,
	];
	const denied = (status: number) =>
		errors.find(
			(error) => error instanceof ApiError && error.status === status,
		);
	const err = denied(401) ?? denied(403) ?? errors.find(Boolean);
	const [expired, setExpired] = useState(false);
	const unauthorized = expired || !!denied(401);
	const forbidden = !!denied(403);

	useEffect(() => {
		if (!unauthorized) return;
		void cache.cancelQueries();
		cache.clear();
		history.replaceState({ sessionExpired: true }, "", "/sign-in");
		window.dispatchEvent(new PopStateEvent("popstate"));
		void auth?.signOut().catch(() => {});
	}, [cache, unauthorized]);
	useEffect(() => {
		if (!forbidden || unauthorized) return;
		for (const query of cache.getQueryCache().findAll()) {
			const { error, data } = query.state;
			if (
				error instanceof ApiError &&
				error.status === 403 &&
				data !== undefined
			) {
				query.setState({ data: undefined });
			}
		}
	});
	async function signOut() {
		setLocked(true);
		setMessage("");
		try {
			const result = await auth?.signOut();
			if (result?.error) throw new Error();
			await cache.cancelQueries();
			cache.clear();
			history.replaceState(null, "", "/sign-in");
		} catch {
			setMessage("Session sign-out could not finish. Try again.");
			setLocked(false);
		}
	}
	async function change(
		path: string,
		body: unknown,
		method = "POST",
		done = "Saved.",
		reportError = setMessage,
	) {
		setBusy(true);
		setMessage("");
		try {
			const result = await api<
				| {
						id?: string;
						joinCode?: string;
						status?: string;
				  }
				| undefined
			>(path, method, body);
			if (result?.id && result.joinCode) {
				const { id, joinCode } = result;
				cache.setQueryData<ClassRow[]>(["classes"], (current) =>
					current?.map((row) => (row.id === id ? { ...row, joinCode } : row)),
				);
			}
			setMessage(
				result?.joinCode
					? `Share this class code: ${result.joinCode}`
					: result?.status === "pending"
						? "Awaiting teacher approval."
						: done,
			);
			await cache.invalidateQueries();
			return true;
		} catch (e) {
			if (e instanceof ApiError && e.status === 401) {
				setExpired(true);
				return;
			}
			reportError(e instanceof Error ? e.message : "Unable to save.");
		} finally {
			setBusy(false);
		}
	}

	if (unauthorized) return <LoadingState message="Returning to sign-in?" />;
	if (forbidden) {
		return (
			<div className="workspace">
				<h1>Access denied</h1>
				<p role="alert">
					{detail
						? "You don?t have access to this class."
						: "You don?t have access to this page."}
				</p>
				{detail && (
					<Button
						variant="outline"
						className="class-back"
						onClick={() => navigate("/classes")}
					>
						<ArrowLeft aria-hidden="true" size={16} /> Back to classes
					</Button>
				)}
				<Button onClick={() => cache.invalidateQueries()}>Retry</Button>
			</div>
		);
	}
	if (!user && !err && !message)
		return <LoadingState message="Loading your account..." />;
	if (
		user?.status === "needsOnboarding" &&
		email &&
		requestedTeacherSignup(email)
	) {
		return (
			<div className="workspace">
				<section>
					<header className="workspace-heading">
						<h1>Teacher access</h1>
					</header>
					<p>
						Ask your organization administrator to provision this email for
						teacher access, then sign in again.
					</p>
					<Button onClick={signOut}>Sign out</Button>
				</section>
			</div>
		);
	}
	const org = directory.data?.organization;
	const page = (teacher ? teacherPages : studentPages).find(
		(item) => item.path === path,
	);
	const selectedClass = classes.data?.find(
		(row) => `/classes/${encodeURIComponent(row.id)}` === path,
	);
	let heading = page?.label ?? "Page unavailable";
	if (!active) {
		heading = user
			? teacher
				? "Set up your organization"
				: "Choose your organization"
			: "Account";
	} else if (overview || classList) {
		heading = teacher ? "Teacher dashboard" : "Student dashboard";
	} else if (accountSettings) {
		heading = "Account settings";
	} else if (detail) {
		heading = selectedClass?.name ?? "Class details";
	} else if (organizationSettings && teacher) {
		heading = "Organization management";
	}
	function toggleClasses() {
		if (classList) {
			setClassesOpen(false);
			navigate("/dashboard");
			return;
		}
		setClassesOpen((open) => !open);
	}
	const accountMenu = (
		collapsed: boolean,
		container?: import("react").RefObject<HTMLDialogElement | null>,
	) => (
		<AccountMenu
			name={user?.displayName ?? name}
			active={active}
			role={user?.role}
			collapsed={collapsed}
			container={container}
			busy={locked}
			onSignOut={signOut}
		/>
	);
	return (
		<DashboardLayout
			teacher={teacher}
			path={overview ? "/dashboard" : path}
			onToggleClasses={active ? toggleClasses : undefined}
			classesPanel={
				active && showClasses ? (
					<aside
						id="classes-sheet"
						className="classes-sheet"
						aria-labelledby="classes-sheet-heading"
					>
						<div className="classes-sheet-content">
							<header className="class-section-heading">
								<h2 id="classes-sheet-heading">
									{teacher ? "Classes" : "My classes"}
								</h2>
								<Button
									variant="outline"
									size="icon"
									aria-label="Close classes"
									onClick={toggleClasses}
								>
									<X aria-hidden="true" />
								</Button>
							</header>
							<Button
								onClick={() => {
									setMessage("");

									setCreateClassError("");
									classDialog.current?.showModal();
								}}
							>
								{teacher ? "Create class" : "Enter class code"}
							</Button>
							{classes.isPending && (
								<LoadingState inline message="Loading classes…" />
							)}
							{classes.data?.length === 0 && <p>No classes yet.</p>}
							{Boolean(classes.data?.length) && (
								<ul className="classes-sheet-list">
									{classes.data?.map((classroom) => (
										<li key={classroom.id}>
											<a
												href={`/classes/${encodeURIComponent(classroom.id)}`}
												onClick={(event) => {
													if (
														event.metaKey ||
														event.ctrlKey ||
														event.shiftKey ||
														event.altKey
													)
														return;
													event.preventDefault();
													navigate(event.currentTarget.pathname);
												}}
											>
												{classroom.name}
												{!teacher && classroom.teacherName && (
													<p>Instructor: {classroom.teacherName}</p>
												)}
												<p>{formatClassDates(classroom)}</p>
											</a>
										</li>
									))}
								</ul>
							)}
						</div>
					</aside>
				) : null
			}
			account={accountMenu}
		>
			<div className="workspace">
				<header className="workspace-heading">
					<h1 id="workspace-page-heading">{heading}</h1>
				</header>
				{err && (
					<p role="alert">
						{err.message}{" "}
						<Button type="button" onClick={() => cache.invalidateQueries()}>
							Retry
						</Button>
					</p>
				)}

				{user && !active && (
					<section>
						{teacher ? (
							<>
								{invite && (
									<Button
										disabled={busy}
										type="button"
										onClick={() =>
											change("organization/invitations/accept", {
												token: invite,
											})
										}
									>
										Accept teacher invitation
									</Button>
								)}
								<form onSubmit={(e) => change("organization", formValues(e))}>
									{detailsFields()}
									<Button disabled={busy} type="submit">
										Create organization
									</Button>
								</form>
							</>
						) : (
							<form onSubmit={(e) => change("account/student", formValues(e))}>
								<label htmlFor="dashboard-field-2">
									Display name
									<Input
										id="dashboard-field-2"
										name="displayName"
										required
										maxLength={120}
										defaultValue={name}
									/>
								</label>
								<label>
									Organization
									<select name="organizationId" defaultValue="" required>
										<option value="" disabled>
											Select an organization
										</option>
										{organizations.data?.map((o) => (
											<option key={o.id} value={o.id}>
												{o.name} — {o.description}
											</option>
										))}
									</select>
								</label>
								<Button
									disabled={busy || !organizations.data?.length}
									type="submit"
								>
									Join organization
								</Button>
							</form>
						)}
					</section>
				)}
				{active && (accountSettings || (organizationSettings && teacher)) && (
					<Button
						type="button"
						variant="ghost"
						onClick={() => navigate("/dashboard")}
					>
						Back to dashboard
					</Button>
				)}
				{active && accountSettings && (
					<section>
						<p>{user.email}</p>
						{user.organization?.name && <p>{user.organization.name}</p>}
						<Badge variant="secondary">
							{isManager
								? "Organization manager"
								: teacher
									? "Teacher"
									: "Student"}
						</Badge>
						<form onSubmit={(e) => change("account", formValues(e), "PATCH")}>
							<label htmlFor="dashboard-field-3">
								Display name
								<Input
									id="dashboard-field-3"
									name="displayName"
									defaultValue={user.displayName}
									required
									maxLength={120}
								/>
							</label>
							<Button disabled={busy} type="submit">
								Save profile
							</Button>
						</form>
					</section>
				)}
				{active && detail && (
					<div className="class-detail">
						<Button
							variant="outline"
							className="class-back"
							onClick={() => navigate("/classes")}
						>
							<ArrowLeft aria-hidden="true" size={16} /> Back to classes
						</Button>
						{classes.isSuccess && !selectedClass && (
							<p>This class is unavailable.</p>
						)}
						{classes.isPending && (
							<LoadingState inline message="Loading class…" />
						)}
						{selectedClass && (
							<div className="class-detail-panel">
								<h2>{teacher ? "Class access" : "Enrollment"}</h2>
								<ClassCard
									detail
									classroom={selectedClass}
									code={
										teacher ? (selectedClass.joinCode ?? undefined) : undefined
									}
									teacher={teacher}
									busy={busy}
									generate={() =>
										change(`classes/${selectedClass.id}/join-code`, undefined)
									}
									approve={(id) =>
										change(
											`classes/${selectedClass.id}/enrollments/${id}/approve`,
											undefined,
										)
									}
								/>
							</div>
						)}
						{detail && teacher && selectedClass && (
							<div className="class-detail-panel" key={selectedClass.id}>
								<h2>Class settings</h2>
								<form
									noValidate
									onChange={() => setEditClassError("")}
									onSubmit={(event) => {
										const { name, startsOn, endsOn } = formValues(event);
										setEditClassError("");
										if (!String(name).trim()) {
											setEditClassError("Enter a class name.");
											return;
										}
										if (
											Boolean(startsOn) !== Boolean(endsOn) ||
											(!startsOn && Boolean(selectedClass.startsOn)) ||
											(startsOn && String(endsOn) < String(startsOn))
										) {
											setEditClassError(
												"Choose both dates. End date must be on or after the start date.",
											);
											return;
										}
										change(
											`classes/${selectedClass.id}`,
											startsOn
												? { name, ...classDateRange(startsOn, endsOn) }
												: { name, term: selectedClass.term },
											"PATCH",
											"Class details saved.",
											setEditClassError,
										);
									}}
								>
									<label htmlFor="edit-class-name">
										Class name
										<Input
											id="edit-class-name"
											name="name"
											required
											maxLength={160}
											defaultValue={selectedClass.name}
										/>
									</label>
									<ClassDateFields
										prefix="edit-class"
										classroom={selectedClass}
									/>
									{editClassError && (
										<p className="class-form-error" role="alert">
											{editClassError}
										</p>
									)}
									<Button disabled={busy} type="submit">
										Save class details
									</Button>
								</form>
								{archiveCandidate === selectedClass.id ? (
									<fieldset>
										<legend>Confirm class archive</legend>
										<p>
											Archiving removes the class from active views and
											preserves its records.
										</p>
										<Button
											type="button"
											disabled={busy}
											onClick={() =>
												change(
													`classes/${selectedClass.id}/archive`,
													undefined,
													"POST",
													"Class archived.",
												)
											}
										>
											Confirm archive
										</Button>
										<Button
											type="button"
											variant="ghost"
											disabled={busy}
											onClick={() => setArchiveCandidate(undefined)}
										>
											Cancel
										</Button>
									</fieldset>
								) : (
									<Button
										type="button"
										variant="outline"
										disabled={busy}
										onClick={() => setArchiveCandidate(selectedClass.id)}
									>
										Archive class
									</Button>
								)}
							</div>
						)}
					</div>
				)}
				{active &&
					organizationSettings &&
					teacher &&
					(isManager ? (
						<>
							{directory.isPending && (
								<LoadingState inline message="Loading organization…" />
							)}
							{directory.data && (
								<section>
									<form
										onSubmit={(e) =>
											change("organization", formValues(e), "PATCH")
										}
									>
										{detailsFields(org)}
										<Button disabled={busy} type="submit">
											Save organization
										</Button>
									</form>
									<form
										onSubmit={(e) =>
											change(
												"organization/invitations",
												formValues(e),
												"POST",
												"Invitation sent.",
											)
										}
									>
										<label htmlFor="dashboard-field-7">
											Teacher email
											<Input
												id="dashboard-field-7"
												type="email"
												required
												name="email"
											/>
										</label>
										<Button disabled={busy} type="submit">
											Invite teacher
										</Button>
									</form>
									<OrganizationDirectory
										people={directory.data.people}
										classes={directory.data.classes}
									/>
								</section>
							)}
						</>
					) : (
						<section>
							<p>Only organization managers can access these settings.</p>
						</section>
					))}
				{active && (overview || classList) && (
					<section aria-labelledby="dashboard-classes-heading">
						<div className="class-section-heading">
							<h2 id="dashboard-classes-heading">
								{teacher ? "Your classes" : "My classes"}
							</h2>
							<Button variant="outline" onClick={toggleClasses}>
								View all classes
							</Button>
						</div>
						{classes.isPending && (
							<LoadingState inline message="Loading classes…" />
						)}
						{classes.data?.length === 0 && <p>No classes yet.</p>}
						{Boolean(classes.data?.length) && (
							<div className="class-tile-grid">
								{classes.data?.slice(0, 2).map((classroom) => (
									<ClassCard
										key={classroom.id}
										classroom={{
											...classroom,
											teacherName:
												classroom.teacherName ??
												(teacher ? (user?.displayName ?? name) : undefined),
										}}
										preview
										teacher={teacher}
									/>
								))}
							</div>
						)}
					</section>
				)}
				{active && (
					<dialog
						ref={classDialog}
						aria-labelledby="class-dialog-title"
						className="class-dialog"
					>
						<h2 id="class-dialog-title">
							{teacher ? "Create class" : "Request class access"}
						</h2>
						<form
							noValidate
							onChange={() => setCreateClassError("")}
							onSubmit={async (event) => {
								const form = event.currentTarget;
								const body = formValues(event);
								setCreateClassError("");
								if (!String(teacher ? body.name : body.code).trim()) {
									setCreateClassError(
										teacher ? "Enter a class name." : "Enter a class code.",
									);
									return;
								}
								if (teacher && (!body.startsOn || !body.endsOn)) {
									setCreateClassError("Choose a start date and an end date.");
									return;
								}
								if (teacher && String(body.endsOn) < String(body.startsOn)) {
									setCreateClassError(
										"End date must be on or after the start date.",
									);
									return;
								}
								const saved = await change(
									teacher ? "classes" : "classes/join",
									teacher
										? {
												name: body.name,
												...classDateRange(body.startsOn, body.endsOn),
											}
										: body,
									"POST",
									undefined,
									setCreateClassError,
								);
								if (saved) {
									form.reset();
									classDialog.current?.close();
								}
							}}
						>
							<label htmlFor="new-class-name">
								{teacher ? "Class name" : "Class code"}
								<Input
									id="new-class-name"
									name={teacher ? "name" : "code"}
									required
									maxLength={teacher ? 160 : 64}
								/>
							</label>
							{teacher && <ClassDateFields prefix="new-class" />}
							{createClassError && (
								<p className="class-form-error" role="alert">
									{createClassError}
								</p>
							)}
							<div className="class-dialog-actions">
								<Button
									variant="ghost"
									type="button"
									onClick={() => classDialog.current?.close()}
								>
									Cancel
								</Button>
								<Button type="submit" disabled={busy}>
									{teacher ? "Create class" : "Request access"}
								</Button>
							</div>
						</form>
					</dialog>
				)}
				{active && studentsPage && teacher && (
					<section>
						<p>Pending enrollment requests for your classes.</p>
						{classes.isPending && (
							<LoadingState inline message="Loading students…" />
						)}
						{classes.isSuccess &&
							!classes.data.some((row) => row.requests?.length) && (
								<p>No pending requests.</p>
							)}
						{classes.data
							?.filter((row) => row.requests?.length)
							.map((row) => (
								<article key={row.id}>
									<h2>{row.name}</h2>
									<ul>
										{row.requests?.map((request) => (
											<li key={request.id}>{request.displayName}</li>
										))}
									</ul>
									<Button
										variant="link"
										onClick={() =>
											navigate(`/classes/${encodeURIComponent(row.id)}`)
										}
									>
										Manage enrollment
									</Button>
								</article>
							))}
						{isManager && directory.data && (
							<>
								<h2>Approved students</h2>
								{directory.data.classes
									.filter((row) =>
										classes.data?.some((owned) => owned.id === row.id),
									)
									.map((row) => (
										<article key={row.id}>
											<h3>{row.name}</h3>
											{row.roster.length ? (
												<ul>
													{row.roster.map((student) => (
														<li key={student.id}>{student.displayName}</li>
													))}
												</ul>
											) : (
												<p>No approved students.</p>
											)}
										</article>
									))}
							</>
						)}
					</section>
				)}
				{active && page && "placeholder" in page && (
					<section>
						<p>
							{path === "/modules"
								? "Modules will be listed here. Simulation practice takes place in the Safety First Android app."
								: path === "/training-manuals"
									? "Training manuals will be available to read here on the web."
									: "This page is not available yet."}
						</p>
						<Button variant="link" onClick={() => navigate("/dashboard")}>
							Back to overview
						</Button>
					</section>
				)}
				{active && !overview && !detail && !accountSettings && !page && (
					<section>
						<p>This page could not be found for your account.</p>
						<Button variant="link" onClick={() => navigate("/dashboard")}>
							Back to overview
						</Button>
					</section>
				)}
				<p className="workspace-status" role="status">
					{message}
				</p>
			</div>
		</DashboardLayout>
	);
}
