import { useQuery, useQueryClient } from "@tanstack/react-query";
import { type FormEvent, useState } from "react";
import { BrandLogo } from "@/components/branding";
import { LoadingState } from "@/components/loading";
import { Badge, Button, Input } from "@/components/ui";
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
	const settings = accountSettings || organizationSettings;
	const [message, setMessage] = useState("");
	const [busy, setBusy] = useState(false);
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
		enabled: active && !settings && !locked,
	});
	const directory = useQuery({
		queryKey: ["directory"],
		queryFn: () => api<Directory>("organization/directory"),
		enabled: organizationSettings && isManager && !locked,
	});
	const err = [
		account.error,
		organizations.error,
		settings ? null : classes.error,
		organizationSettings ? directory.error : null,
	].find(Boolean);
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
				await signOut();
				return;
			}
			setMessage(e instanceof Error ? e.message : "Unable to save.");
		} finally {
			setBusy(false);
		}
	}

	if (err instanceof ApiError && err.status === 401) {
		return (
			<div className="workspace">
				<p role="alert">Your session expired.</p>
				<Button type="button" onClick={signOut}>
					Sign in again
				</Button>
			</div>
		);
	}
	if (!user && !err && !message)
		return <LoadingState message="Loading your account…" />;
	if (
		user?.status === "needsOnboarding" &&
		email &&
		requestedTeacherSignup(email)
	) {
		return (
			<div className="workspace">
				<section>
					<h1>Teacher access</h1>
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
	return (
		<div className="workspace">
			<header className="workspace-header">
				<BrandLogo />
				<AccountMenu
					name={user?.displayName ?? name}
					active={active}
					isManager={isManager}
					busy={locked}
					onSignOut={signOut}
				/>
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
					<h1>
						{teacher ? "Set up your organization" : "Choose your organization"}
					</h1>
					{teacher ? (
						<>
							{invite && (
								<Button
									disabled={busy}
									type="button"
									onClick={() =>
										change("organization/invitations/accept", { token: invite })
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
			{active && !settings && (
				<div className="workspace-heading">
					<div>
						<h1>{teacher ? "Teacher dashboard" : "Student dashboard"}</h1>
					</div>
				</div>
			)}
			{active && settings && (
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
					<h1 className="text-2xl font-bold">Account settings</h1>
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
			{active && !settings && (
				<section>
					<h2>My classes</h2>
					{classes.isPending && (
						<LoadingState inline message="Loading classes…" />
					)}
					{classes.data?.length === 0 && (
						<p className="empty-state">
							{teacher
								? "Create your first class to share a join code."
								: "Enter a class code to request access."}
						</p>
					)}
					{classes.data?.map((c) => (
						<ClassCard
							key={c.id}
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
					{teacher ? (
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
					)}
				</section>
			)}
			{active &&
				organizationSettings &&
				(isManager ? (
					<>
						{directory.isPending && (
							<LoadingState inline message="Loading organization…" />
						)}
						{directory.data && (
							<section>
								<h1 className="text-2xl font-bold">Organization management</h1>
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
						<h1 className="text-2xl font-bold">Organization management</h1>
						<p>Only organization managers can access these settings.</p>
					</section>
				))}
			<p className="workspace-status" role="status">
				{message}
			</p>
		</div>
	);
}
