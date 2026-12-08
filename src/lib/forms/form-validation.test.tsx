// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { formValues } from "./form-validation";

afterEach(cleanup);

test("uses only the field label in required errors", () => {
	render(
		<form
			aria-label="Classroom settings"
			onSubmit={(event) => formValues(event, vi.fn())}
		>
			<label>
				Organization
				<select name="organizationId" required>
					<option value="">Choose an organization</option>
					<option value="school">Sample School</option>
				</select>
			</label>
			<label>
				Display name
				<span data-character-limit>
					<input name="displayName" required />
					<span>0/120</span>
				</span>
			</label>
			<button type="submit">Save</button>
		</form>,
	);
	fireEvent.submit(screen.getByRole("form", { name: "Classroom settings" }));
	expect(
		screen.getAllByRole("alert").map((alert) => alert.textContent),
	).toEqual(["Organization is required.", "Display name is required."]);
});

test("returns the normalized values that passed validation", () => {
	const submit = vi.fn();
	render(
		<form
			id="class-enrollment-form"
			aria-label="Classroom settings"
			onSubmit={(event) => submit(formValues(event, vi.fn()))}
		>
			<input name="code" defaultValue="  SAMPLE-123  " required />
			<input
				name="email"
				type="email"
				defaultValue="  teacher@example.test  "
			/>
			<button type="submit">Save</button>
		</form>,
	);
	fireEvent.submit(screen.getByRole("form", { name: "Classroom settings" }));
	expect(submit).toHaveBeenCalledWith({
		code: "SAMPLE-123",
		email: "teacher@example.test",
	});
});
