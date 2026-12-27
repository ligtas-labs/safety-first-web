import { z } from "zod";
import { fieldLength } from "@/lib/forms/field-lengths";

export const authDefaults = {
	email: "",
	password: "",
	confirmPassword: "",
	name: "",
	otp: "",
};

const email = z.string().trim().check(z.email("Enter a valid email address."));
const password = z.string().min(1, "Enter your password.");
const newPassword = z.string().min(8, "Use at least eight characters.");

const base = z.object({
	email: z.string(),
	password: z.string(),
	confirmPassword: z.string(),
	name: z.string(),
	otp: z.string(),
});

export const authSchemas = {
	signin: base.extend({ email, password }),
	"signup-1": base
		.extend({ email, password: newPassword })
		.refine((value) => value.confirmPassword === value.password, {
			path: ["confirmPassword"],
			message: "Passwords do not match.",
		}),
	"signup-2": base.extend({
		name: z
			.string()
			.trim()
			.min(1, "Enter your display name.")
			.max(
				fieldLength.displayName,
				`Use ${fieldLength.displayName} characters or fewer.`,
			),
	}),
	recover: base.extend({ email }),
	reset: base.extend({ password: newPassword }),
	verify: base.extend({
		otp: z
			.string()
			.regex(/^[0-9]{6}$/, "Enter the six-digit verification code."),
	}),
};

export function fieldError(
	id: string,
	errors: readonly ({ message: string } | undefined)[],
) {
	const error = errors[0]?.message;
	return {
		error,
		"aria-invalid": error ? true : undefined,
		"aria-describedby": error ? `${id}-error` : undefined,
	};
}
