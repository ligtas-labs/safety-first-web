import { lazy } from "react";
export const OrganizationSettingsPage = lazy(() =>
	import("./pages/organization-settings-page").then((module) => ({
		default: module.OrganizationSettingsPage,
	})),
);

export { useDirectory } from "./hooks/use-directory";
export { useOrganizations } from "./hooks/use-organizations";
export { OrganizationSetupPage } from "./pages/organization-setup-page";
export type { Directory, Org } from "./types/organizations-types";
