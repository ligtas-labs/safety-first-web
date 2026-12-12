import { apiCommand } from "@/lib/api-command";
import { ApiError, api } from "@/lib/auth-client";
import type { Org } from "../types/organizations-types";

export function getOrganizations() {
	return api<Org[]>("account/organizations");
}

export function getOrganizationDetails() {
	return api<Org>("organization/details");
}

const organizationQueries = [
	"account",
	"organizations",
	"organization-details",
];
export const updateOrganization = (body: unknown) =>
	apiCommand("organization", organizationQueries, "PATCH", body);
export const inviteTeacher = (body: unknown) =>
	apiCommand("organization/invitations", organizationQueries, "POST", body);
export const acceptInvitation = (token: string) =>
	apiCommand("organization/invitations/accept", organizationQueries, "POST", {
		token,
	});

export type InvitationPreview = {
	email: string;
	organizationName: string;
	role: "Teacher" | "Organization Moderator";
	accepted: boolean;
};

export async function getInvitationPreview(
	token: string,
	signal: AbortSignal,
): Promise<InvitationPreview> {
	const response = await fetch(
		`${import.meta.env.VITE_API_BASE_URL ?? ""}/api/organization/invitations/preview`,
		{
			method: "POST",
			signal,
			cache: "no-store",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ token }),
		},
	);
	if (!response.ok) throw new ApiError(response.status);
	return response.json();
}
