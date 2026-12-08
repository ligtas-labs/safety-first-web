import { apiCommand } from "@/lib/api-command";

export function decideEnrollment(
	classId: string,
	id: string,
	action: "approve" | "deny" | "revoke",
) {
	return {
		...apiCommand(`classes/${classId}/enrollments/${id}/${action}`, [
			"classes",
		]),
		enrollmentDecision: true as const,
	};
}
