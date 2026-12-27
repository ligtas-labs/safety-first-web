import { apiCommand } from "@/lib/api-command";

export function decideEnrollment(
	classId: string,
	id: string | string[],
	action: "approve" | "deny" | "revoke",
) {
	return {
		...(typeof id === "string"
			? apiCommand(`classes/${classId}/enrollments/${id}/${action}`, [
					"classes",
				])
			: apiCommand(
					`classes/${classId}/enrollments/batch`,
					["classes"],
					"POST",
					{ enrollmentIds: id, action },
				)),
		enrollmentDecision: true as const,
	};
}
