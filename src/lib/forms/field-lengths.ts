export const inputLength = {
	xs: 6,
	sm: 40,
	md: 80,
	lg: 120,
	xl: 160,
	long: 2000,
} as const;

export const fieldLength = {
	verificationCode: inputLength.xs,
	courseCode: inputLength.sm,
	classStub: inputLength.sm,
	classCode: 64,
	courseTitle: inputLength.md,
	displayName: inputLength.lg,
	organizationName: inputLength.xl,
	search: inputLength.xl,
	email: 254,
	organizationDescription: inputLength.long,
} as const;
