import type { FormEvent } from "react";
import { decideEnrollment } from "@/features/enrollment";
import type { SaveChange } from "@/lib/api-command";
import { formValues } from "@/lib/forms/form-validation";
import {
	archiveClass,
	issueJoinCode,
	republishClass,
	updateClass,
} from "../api/classes-api";
import type { ClassRow } from "../types/classes-types";
import { showDuplicateStub } from "../utils/stub-code-error";

const decisions = {
	approve: "approved",
	deny: "denied",
	revoke: "revoked",
};

export function useClassDetailActions(
	selectedClass: ClassRow | undefined,
	change: SaveChange,
	setEditClassError: (message: string) => void,
) {
	function republish(event: FormEvent<HTMLFormElement>) {
		if (!selectedClass) return;

		const values = formValues(event, setEditClassError);

		const today = new Intl.DateTimeFormat("sv-SE", {
			timeZone: "Asia/Manila",
		}).format(new Date());

		const end = values?.endsOn || selectedClass.endsOn;

		if (end && String(end) < today) {
			setEditClassError(
				"Choose an end date on or after today to republish this class.",
			);

			return;
		}

		if (values)
			void change(
				republishClass(selectedClass.id, {
					endsOn: values.endsOn || null,
				}),

				"Class republished.",

				(message, status) =>
					setEditClassError(
						status === 409
							? "Publish the course before republishing this class."
							: message,
					),
			);
	}

	function saveDetails(event: FormEvent<HTMLFormElement>) {
		if (!selectedClass) return;

		const form = event.currentTarget;
		const body = formValues(event, setEditClassError);

		if (!body) return;

		const { startsOn, endsOn, stubCode } = body;

		change(
			updateClass(
				selectedClass.id,
				startsOn ? { stubCode, startsOn, endsOn } : { stubCode },
			),

			"Class details saved.",
			(message, status) => {
				if (status === 409) showDuplicateStub(form);
				else setEditClassError(message);
			},
		);
	}

	async function decide(id: string | string[], action: keyof typeof decisions) {
		if (!selectedClass) return;
		return change(
			decideEnrollment(selectedClass.id, id, action),
			`${typeof id === "string" ? "Enrollment" : "Selected enrollments"} ${decisions[action]}.`,
		);
	}

	async function saveCode(replace: boolean) {
		if (!selectedClass) return;
		return change(issueJoinCode(selectedClass.id, replace));
	}

	async function archive() {
		if (!selectedClass) return;
		return change(archiveClass(selectedClass.id), "Class archived.");
	}

	return {
		republish,
		saveDetails,
		decide,
		generate: () => saveCode(false),
		replaceCode: () => saveCode(true),
		archive,
	};
}
