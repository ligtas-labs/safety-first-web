export type Account = {
	status: string;

	id?: string;

	role?: "student" | "teacher";

	displayName?: string;

	email?: string;

	organization?: { name: string; isManager: boolean };
};
