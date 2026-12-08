import { showFieldError } from "@/lib/forms/form-validation";

export function showDuplicateStub(form: HTMLFormElement) {
	const field = form.elements.namedItem("stubCode");
	if (!(field instanceof HTMLInputElement)) return;
	showFieldError(field, "This course already has a class with that stub code.");
	field.focus();
}
