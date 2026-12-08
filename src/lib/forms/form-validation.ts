import type { FormEvent } from "react";
import { z } from "zod";

const fieldMessages = new WeakMap<HTMLElement, HTMLParagraphElement>();

let fieldMessageId = 0;

export function clearFieldMessage(field: HTMLElement) {
	const message = fieldMessages.get(field);

	if (!message) return;

	const descriptions = (field.getAttribute("aria-describedby") ?? "")

		.split(/\s+/)

		.filter((id) => id && id !== message.id);

	if (descriptions.length)
		field.setAttribute("aria-describedby", descriptions.join(" "));
	else field.removeAttribute("aria-describedby");

	field.removeAttribute("aria-invalid");

	message.remove();

	fieldMessages.delete(field);
}

export function showFieldError(
	control: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement,

	text: string,
) {
	const message = document.createElement("p");

	message.id = `dashboard-field-error-${++fieldMessageId}`;

	message.className = "dashboard-field-error";

	message.setAttribute("role", "alert");

	message.textContent = text;

	(
		control.closest("[data-character-limit]") ??
		control.labels?.[0] ??
		control
	).after(message);

	fieldMessages.set(control, message);

	control.setAttribute("aria-invalid", "true");

	control.setAttribute(
		"aria-describedby",

		[control.getAttribute("aria-describedby"), message.id]

			.filter(Boolean)

			.join(" "),
	);
}

export function clearFieldError(event: FormEvent<HTMLFormElement>) {
	if (event.target instanceof HTMLElement) clearFieldMessage(event.target);
}

export function formValues(
	event: FormEvent<HTMLFormElement>,

	report: (error: string) => void,
) {
	event.preventDefault();

	const form = event.currentTarget;

	const values = Object.fromEntries(new FormData(form));

	const shape: Record<string, z.ZodType<string>> = {};

	const controls = Array.from(form.elements)

		.filter(
			(control) =>
				control instanceof HTMLInputElement ||
				control instanceof HTMLSelectElement ||
				control instanceof HTMLTextAreaElement,
		)

		.filter((control) => control.name && !control.disabled);

	for (const control of controls) {
		clearFieldMessage(control);

		const labelCopy = control.labels?.[0]?.cloneNode(true) as
			| HTMLLabelElement
			| undefined;
		labelCopy
			?.querySelectorAll("input, select, textarea, [data-character-limit]")
			.forEach((node) => {
				node.remove();
			});
		const label = labelCopy?.textContent?.trim() || "This field";

		let field = z.string();

		if (control.required) field = field.trim().min(1, `${label} is required.`);

		if ("maxLength" in control && control.maxLength > 0)
			field = field.max(control.maxLength, `${label} is too long.`);

		if (control instanceof HTMLInputElement && control.type === "email")
			field = field.trim().email("Enter a valid email address.");

		if (control.name === "code" && form.id === "class-enrollment-form")
			field = field.refine(
				(value) => !value || /^[A-Za-z0-9-]+$/.test(value),

				"Use only letters, numbers, and hyphens.",
			);

		shape[control.name] =
			control.name === "joinCodePrefix"
				? z

						.string()

						.regex(
							/^(?:[A-Za-z]{2,3})?$/,

							"Enter two or three letters for the prefix.",
						)
				: field;
	}

	const result = z

		.object(shape)

		.superRefine((data, ctx) => {
			const startsOn = data.startsOn;

			const endsOn = data.endsOn;

			if (typeof startsOn !== "string" || typeof endsOn !== "string") return;

			if (startsOn && endsOn && endsOn < startsOn) {
				ctx.addIssue({
					code: "custom",

					path: ["endsOn"],

					message: "End date must be on or after the start date.",
				});
			} else if (Boolean(startsOn) !== Boolean(endsOn)) {
				ctx.addIssue({
					code: "custom",

					path: [startsOn ? "endsOn" : "startsOn"],

					message: "Choose a start date and an end date.",
				});
			}
		})

		.safeParse(values);

	if (!result.success) {
		const invalid = controls.filter((control) =>
			result.error.issues.some((issue) => issue.path[0] === control.name),
		);

		for (const control of invalid) {
			const issue = result.error.issues.find(
				(item) => item.path[0] === control.name,
			);

			showFieldError(control, issue?.message ?? "Check this field.");
		}

		report("");

		invalid[0]?.focus();

		return null;
	}

	report("");

	return result.data;
}
