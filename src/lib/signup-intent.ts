export function rememberTeacherSignup(email: string) {
	try {
		localStorage.setItem(
			`safety-first:teacher-signup:${email.toLowerCase()}`,
			"true",
		);
	} catch {}
}

export function requestedTeacherSignup(email: string) {
	try {
		return (
			localStorage.getItem(
				`safety-first:teacher-signup:${email.toLowerCase()}`,
			) === "true"
		);
	} catch {
		return false;
	}
}
