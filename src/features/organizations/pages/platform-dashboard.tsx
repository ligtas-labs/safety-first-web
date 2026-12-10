import { notify } from "@/components/shared/notifications";
import { AccountMenu, AccountSettingsPage } from "@/features/account";
import { useUpdateAuthProfile } from "@/features/account/hooks/use-update-auth-profile";
import { DashboardBreadcrumb } from "@/features/dashboard/components/dashboard-breadcrumb";
import { DashboardLayout } from "@/layouts/dashboard-layout";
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
	const updateProfile = useUpdateAuthProfile();
	const role = "Superadmin";
	const heading = accountSettings
		? "Account settings"
		: invitations
			? "Invitations"
			: "Organization Management";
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
				<DashboardBreadcrumb
					current={heading}
					parents={
						accountSettings || invitations
							? [{ label: "Organization Management", href: "/dashboard" }]
							: []
					}
				/>
				<header className="workspace-heading">
					<h1>{heading}</h1>
				</header>
				{accountSettings ? (
					<AccountSettingsPage
						name={name}
						email={email}
						role={role}
						profileDescription="Choose the name shown in your account menu."
						busy={updateProfile.isPending}
						onInput={clearFieldError}
						onSave={(event) => {
							const values = formValues(event, (error) =>
								notify(error, "error"),
							);
							if (typeof values?.displayName === "string")
								updateProfile.mutate(values.displayName);
						}}
					/>
				) : invitations ? (
					<PlatformInvitationsPage />
				) : (
					<PlatformOrganizationsPage />
				)}
			</div>
		</DashboardLayout>
	);
}
