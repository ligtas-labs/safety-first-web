import { apiCommand } from "@/lib/api-command";
import { api } from "@/lib/auth-client";
import type { Directory, Org } from "../types/organizations-types";

export function getOrganizations() {
	return api<Org[]>("account/organizations");
}

export function getDirectory() {
	return api<Directory>("organization/directory");
}

const organizationQueries = ["account", "organizations", "directory"];
export const createOrganization = (body: unknown) =>
	apiCommand("organization", organizationQueries, "POST", body);
export const updateOrganization = (body: unknown) =>
	apiCommand("organization", organizationQueries, "PATCH", body);
export const inviteTeacher = (body: unknown) =>
	apiCommand("organization/invitations", organizationQueries, "POST", body);
export const acceptInvitation = (token: string) =>
	apiCommand("organization/invitations/accept", organizationQueries, "POST", {
		token,
	});
