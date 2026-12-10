import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { AccountMenu, AccountSettingsPage } from "@/features/account";
import { DashboardLayout } from "@/layouts/dashboard-layout";
import { auth } from "@/lib/auth-client";
import { clearFieldError, formValues } from "@/lib/forms/form-validation";
import { PlatformInvitationsPage } from "./platform-invitations-page";
import { PlatformOrganizationsPage } from "./platform-organizations-page";

export function PlatformDashboard({
	accountSettings,
	invitations,
	name,
	email,
	signOut,
	signingOut,
}: {
	accountSettings: boolean;
	invitations: boolean;
	name: string;
	email?: string;
	signOut: () => void;
	signingOut: boolean;
}) {
	const [message, setMessage] = useState("");
	const updateProfile = useMutation({
		mutationFn: async (displayName: string) => {
			if (!auth) throw new Error("Profile updates are unavailable.");
			const result = await auth.updateUser({ name: displayName });
			if (result.error) throw new Error("Could not save your profile.");
		},
		onSuccess: () => setMessage("Profile saved."),
		onError: (error) => setMessage(error.message),
	});
	const role = "Superadmin";
	return (
		<DashboardLayout
			teacher={false}
			platformAdmin
			path={
				accountSettings
					? "/account/settings"
					: invitations
						? "/invitations"
						: "/dashboard"
			}
			account={(collapsed, container) => (
				<AccountMenu
					name={name}
					email={email}
					active
					role={role}
					collapsed={collapsed}
					container={container}
					busy={signingOut}
					onSignOut={signOut}
				/>
			)}
		>
			<div className="workspace">
				<header className="workspace-heading">
					<h1>
						{accountSettings
							? "Account settings"
							: invitations
								? "Invitations"
								: "Organizations"}
					</h1>
				</header>
				{accountSettings ? (
					<>
						{message && <p role="status">{message}</p>}
						<AccountSettingsPage
							name={name}
							email={email}
							role={role}
							profileDescription="Choose the name shown in your account menu."
							busy={updateProfile.isPending}
							onInput={clearFieldError}
							onSave={(event) => {
								setMessage("");
								const values = formValues(event, setMessage);
								if (typeof values?.displayName === "string")
									updateProfile.mutate(values.displayName);
							}}
						/>
					</>
				) : invitations ? (
					<PlatformInvitationsPage />
				) : (
					<PlatformOrganizationsPage />
				)}
			</div>
		</DashboardLayout>
	);
}
