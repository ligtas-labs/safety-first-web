import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { notify, notifyError } from "@/components/shared/notifications";
import { useAuth } from "@/contexts/auth-context";
import { api } from "@/lib/auth-client";
import { activityRefreshMs } from "@/lib/query-policy";
import type { Org } from "../types/organizations-types";
import { useOrganizationCatalog } from "./use-organization-catalog";

export type School = Org & {
	disabledAt: string | null;
	createdAt: string;
	activeTeachers: number;
	activeStudents: number;
	managers: { id: string; name: string }[];
};
export type Member = {
	id: string;
	displayName: string;
	email: string;
	role: "teacher" | "student" | "organization_moderator";
	isManager: boolean;
	suspended: boolean;
	joinedAt: string;
	disabled: boolean;
};
export type ManagerInvitation = {
	id: string;
	email: string;
	organizationId: string;
	organizationName: string;
	organizationDisabled: boolean;
	replacesModeratorId?: string | null;
	expiresAt: string;
	sentAt: string;
	deliveryFailed: boolean;
	status: "pending" | "accepted" | "expired" | "revoked";
};
export type InvitationChange = {
	invitation: ManagerInvitation;
	action: "Revoke" | "Replace";
};

const keys = {
	schools: ["platform-organizations"],
	members: ["organization-members"],
	invitations: ["manager-invitation-catalog"],
	requests: ["teacher-requests"],
	activity: ["organization-activity"],
};

export function useSchools() {
	return useOrganizationCatalog<School>(
		keys.schools[0],
		"organization/catalog",
	);
}
export function useSchoolMembers() {
	return useOrganizationCatalog<Member>(
		keys.members[0],
		"organization/members",
	);
}
export function useManagerInvitations() {
	return useOrganizationCatalog<ManagerInvitation>(
		keys.invitations[0],
		"organization/manager-invitations",
	);
}

export function useSchoolChanges() {
	const cache = useQueryClient();
	const create = useMutation({
		onError: notifyError,
		mutationFn: (fields: FormData) =>
			api("organization", "POST", Object.fromEntries(fields)),
		onSuccess: () => {
			notify("Organization created.");
			return cache.invalidateQueries({ queryKey: keys.schools });
		},
	});
	const setStatus = useMutation({
		onError: notifyError,
		mutationFn: (school: School) =>
			api(`organization/${school.id}/status`, "PATCH", {
				disabled: !school.disabledAt,
			}),
		onSuccess: (_, school) => {
			notify(
				school.disabledAt
					? "Organization reactivated."
					: "Organization disabled.",
			);
			return Promise.all([
				cache.invalidateQueries({ queryKey: keys.schools }),
				cache.invalidateQueries({ queryKey: keys.invitations }),
			]);
		},
	});
	return { create, setStatus };
}

export function useInviteManager() {
	const cache = useQueryClient();
	return useMutation({
		onError: notifyError,
		mutationFn: ({
			schoolId,
			email,
			replacesModeratorId,
		}: {
			schoolId: string;
			email: string;
			replacesModeratorId?: string;
		}) =>
			api(`organization/${schoolId}/manager-invitations`, "POST", {
				email,
				...(replacesModeratorId ? { replacesModeratorId } : {}),
			}),
		onSuccess: (_, { replacesModeratorId }) =>
			notify(
				replacesModeratorId
					? "Replacement invitation sent."
					: "Invitation sent.",
			),
		onSettled: () => cache.invalidateQueries({ queryKey: keys.invitations }),
	});
}

export function useManagerInvitationChange() {
	const cache = useQueryClient();
	return useMutation({
		onError: notifyError,
		mutationFn: ({ invitation, action }: InvitationChange) => {
			const path = `organization/${invitation.organizationId}/manager-invitations`;
			return action === "Revoke"
				? api(`${path}/${invitation.id}`, "DELETE")
				: api(path, "POST", {
						email: invitation.email,
						...(invitation.replacesModeratorId
							? { replacesModeratorId: invitation.replacesModeratorId }
							: {}),
					});
		},
		onSuccess: (_, { action }) =>
			notify(
				action === "Revoke"
					? "Invitation revoked."
					: "Replacement invitation sent.",
			),
		onSettled: () => cache.invalidateQueries({ queryKey: keys.invitations }),
	});
}

export function useSchoolMemberChanges() {
	const cache = useQueryClient();
	const invite = useMutation({
		onError: notifyError,
		mutationFn: (email: string) =>
			api("organization/invitations", "POST", { email }),
		onSuccess: () => notify("Teacher invitation sent."),
		onSettled: () => cache.invalidateQueries({ queryKey: keys.activity }),
	});
	const update = useMutation({
		onError: notifyError,
		mutationFn: (member: Member) =>
			api(`organization/members/${member.id}/status`, "PATCH", {
				disabled: !member.suspended,
			}),
		onSuccess: (_, member) => {
			notify(
				member.suspended
					? "School access restored."
					: "School access deactivated.",
			);
			return Promise.all([
				cache.invalidateQueries({ queryKey: keys.members }),
				cache.invalidateQueries({ queryKey: keys.activity }),
			]);
		},
	});
	const bulkUpdate = useMutation({
		mutationFn: ({
			userIds,
			disabled,
		}: {
			userIds: string[];
			disabled: boolean;
		}) => api("organization/members/status", "PATCH", { userIds, disabled }),
		onSuccess: (_, { disabled }) => {
			notify(
				disabled
					? "Selected members deactivated."
					: "Selected members restored.",
			);
			return Promise.all([
				cache.invalidateQueries({ queryKey: keys.members }),
				cache.invalidateQueries({ queryKey: keys.activity }),
			]);
		},
		onError: notifyError,
	});
	return { invite, update, bulkUpdate };
}

export type TeacherRequest = {
	userId: string;
	displayName: string;
	email: string;
	requestedAt: string;
	status: string;
};

type OwnRequest = {
	organizationId: string;
	name: string;
	status: string;
	requestedAt: string;
};

export function useTeacherSchoolRequest() {
	const cache = useQueryClient();
	const subject = useAuth().user?.id;
	const queryKey = ["my-teacher-requests", subject];
	const schools = useQuery({
		queryKey: ["teacher-school-directory", subject],
		queryFn: ({ signal }) =>
			api<Org[]>("account/organizations", "GET", undefined, signal),
	});
	const requests = useQuery({
		queryKey,
		queryFn: ({ signal }) =>
			api<OwnRequest[]>(
				"organization/teacher-requests/mine",
				"GET",
				undefined,
				signal,
			),
	});
	const refresh = () => cache.invalidateQueries({ queryKey: ["account"] });
	const send = useMutation({
		mutationFn: (organizationId: string) =>
			api("organization/teacher-requests", "POST", { organizationId }),
		onSuccess: () => {
			notify("Teacher join request submitted.");
			return Promise.all([cache.invalidateQueries({ queryKey }), refresh()]);
		},
		onError: notifyError,
	});
	return { schools, requests, send, refresh };
}

export function useTeacherRequests() {
	const subject = useAuth().user?.id;
	return useQuery({
		queryKey: [...keys.requests, subject],
		queryFn: ({ signal }) =>
			api<TeacherRequest[]>(
				"organization/teacher-requests",
				"GET",
				undefined,
				signal,
			),
	});
}

export function useTeacherRequestDecision() {
	const cache = useQueryClient();
	return useMutation({
		mutationFn: ({ id, approved }: { id: string; approved: boolean }) =>
			api(`organization/teacher-requests/${id}`, "PATCH", { approved }),
		onSuccess: (_, { approved }) =>
			notify(
				approved ? "Teacher request approved." : "Teacher request declined.",
			),
		onError: notifyError,
		onSettled: () =>
			Promise.all([
				cache.invalidateQueries({ queryKey: keys.requests }),
				cache.invalidateQueries({ queryKey: keys.members }),
				cache.invalidateQueries({ queryKey: keys.activity }),
			]),
	});
}

type Activity = {
	pendingRequests: number;
	pendingInvitations: number;
	pendingInvitationEmails?: string[];
	activeTeachers: number;
	activeStudents: number;
};

export function useSchoolActivity() {
	const subject = useAuth().user?.id;
	return useQuery({
		queryKey: [...keys.activity, subject],
		queryFn: ({ signal }) =>
			api<Activity>("organization/activity", "GET", undefined, signal),
		refetchInterval: activityRefreshMs,
	});
}
