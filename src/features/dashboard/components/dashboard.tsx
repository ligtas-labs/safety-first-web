import { useQuery, useQueryClient } from "@tanstack/react-query";
import { type FormEvent, useEffect, useState } from "react";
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
	id: string;
	name: string;
	term: string;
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
	const overview = [
		"/dashboard",
		"/",
		"/sign-in",
		"/sign-up",
		"/invite",
	].includes(path);
	const detail = path.startsWith("/classes/");
	const classPage = path === "/classes" || detail;
	const studentsPage = path === "/students";
	const [message, setMessage] = useState("");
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
			active && (classPage || overview || (studentsPage && teacher)) && !locked,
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
		} catch (e) {
			if (e instanceof ApiError && e.status === 401) {
				setExpired(true);
				return;
			}
			setMessage(e instanceof Error ? e.message : "Unable to save.");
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
					<Button onClick={() => navigate("/classes")}>Back to classes</Button>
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
	} else if (overview) {
		heading = teacher ? "Teacher dashboard" : "Student dashboard";
	} else if (accountSettings) {
		heading = "Account settings";
	} else if (detail) {
		heading = selectedClass?.name ?? "Class details";
	} else if (organizationSettings && teacher) {
		heading = "Organization management";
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
			account={accountMenu}
		>
			<div className="workspace">
				<header className="workspace-heading">
					<h1>{heading}</h1>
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
				{active && classPage && (
					<section>
						{detail && (
							<Button variant="ghost" onClick={() => navigate("/classes")}>
								Back to classes
							</Button>
						)}
						{detail && classes.isSuccess && !selectedClass && (
							<p>This class is unavailable.</p>
						)}
						{classes.isPending && (
							<LoadingState inline message="Loading classes…" />
						)}
						{!detail && classes.data?.length === 0 && (
							<p className="empty-state">
								{teacher
									? "Create your first class to share a join code."
									: "Enter a class code to request access."}
							</p>
						)}
						{(detail
							? selectedClass
								? [selectedClass]
								: []
							: classes.data
						)?.map((c) => (
							<ClassCard
								key={c.id}
								detail={detail}
								classroom={c}
								code={teacher ? (c.joinCode ?? undefined) : undefined}
								teacher={teacher}
								busy={busy}
								generate={() => change(`classes/${c.id}/join-code`, undefined)}
								approve={(id) =>
									change(`classes/${c.id}/enrollments/${id}/approve`, undefined)
								}
							/>
						))}
						{detail && teacher && selectedClass && (
							<div className="workspace-row" key={selectedClass.id}>
								<form
									onSubmit={(e) =>
										change(
											`classes/${selectedClass.id}`,
											formValues(e),
											"PATCH",
											"Class details saved.",
										)
									}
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
									<label htmlFor="edit-class-term">
										Term
										<Input
											id="edit-class-term"
											name="term"
											required
											maxLength={80}
											defaultValue={selectedClass.term}
										/>
									</label>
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
						{!detail &&
							(teacher ? (
								<form onSubmit={(e) => change("classes", formValues(e))}>
									<label htmlFor="dashboard-field-4">
										Class name
										<Input id="dashboard-field-4" required name="name" />
									</label>
									<label htmlFor="dashboard-field-5">
										Term
										<Input id="dashboard-field-5" name="term" required />
									</label>
									<Button disabled={busy} type="submit">
										Create class
									</Button>
								</form>
							) : (
								<form onSubmit={(e) => change("classes/join", formValues(e))}>
									<label htmlFor="dashboard-field-6">
										Class code
										<Input id="dashboard-field-6" required name="code" />
									</label>
									<Button disabled={busy} type="submit">
										Request class access
									</Button>
								</form>
							))}
					</section>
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
				{active && overview && (
					<section>
						<h2>{teacher ? "Your classes" : "My classes"}</h2>
						<p>
							{classes.data
								? `${classes.data.length} ${classes.data.length === 1 ? "class" : "classes"}`
								: "Find your classes and training resources in the sidebar."}
						</p>
						<Button onClick={() => navigate("/classes")}>View classes</Button>
					</section>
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
				{active && !overview && !classPage && !accountSettings && !page && (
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
