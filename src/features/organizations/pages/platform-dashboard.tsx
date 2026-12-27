import { useEffect } from "react";
import { notify } from "@/components/shared/notifications";
import { AccountMenu, AccountSettingsPage } from "@/features/account";
import { useUpdateAuthProfile } from "@/features/account/hooks/use-update-auth-profile";
import { DashboardBreadcrumb } from "@/features/dashboard/components/dashboard-breadcrumb";
import { DashboardLayout } from "@/layouts/dashboard-layout";
import { navigate } from "@/lib/client-navigation";
import { clearFieldError, formValues } from "@/lib/forms/form-validation";
import { PlatformInvitationsPage } from "./platform-invitations-page";
import { PlatformOrganizationsPage } from "./platform-organizations-page";

export function PlatformDashboard({
	path,
	name,
	email,
	signOut,
	signingOut,
}: {
	path: string;
	name: string;
	email?: string;
	signOut: () => void;
	signingOut: boolean;
}) {
	const updateProfile = useUpdateAuthProfile();
	const accountSettings = path === "/account/settings";
	const invitations = path === "/invitations";
	const destination = accountSettings || invitations ? path : "/organizations";
	useEffect(() => {
		if (path !== destination) navigate(destination, { replace: true });
	}, [path, destination]);
	const role = "Superadmin";
	const heading = accountSettings
		? "Account Settings"
		: invitations
			? "Invitations"
			: "Organization Management";
	return (
		<DashboardLayout
			teacher={false}
			platformAdmin
			path={destination}
			account={(collapsed, container, closeContainer) => (
				<AccountMenu
					name={name}
					email={email}
					active
					role={role}
					collapsed={collapsed}
					container={container}
					closeContainer={closeContainer}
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
							? [{ label: "Organization Management", href: "/organizations" }]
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
