export type Account = {
	status: string;

	id?: string;

	role?: "student" | "teacher" | "organization_moderator";

	displayName?: string;

	email?: string;

	organization?: { name: string; isManager: boolean };
};
