import { lazy } from "react";
export const OrganizationSettingsPage = lazy(() =>
	import("./pages/organization-settings-page").then((module) => ({
		default: module.OrganizationSettingsPage,
	})),
);
export { OrganizationSetupPage } from "./pages/organization-setup-page";
export type { Directory, Org } from "./types/organizations-types";
