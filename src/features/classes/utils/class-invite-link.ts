import { z } from "zod";
import { fieldLength } from "@/lib/forms/field-lengths";

export const CLASS_JOIN_PATH = "/classes/join";
const pendingKey = "safety-first.pending-class-invite";
const codeSchema = z
	.string()
	.refine((value) => !/[\p{Cc}\uFFFD]/u.test(value))
	.trim()
	.min(1)
	.max(fieldLength.classCode);

export function buildClassInviteLink(origin: string, code: string) {
	const url = new URL(CLASS_JOIN_PATH, origin);
	url.searchParams.set("code", codeSchema.parse(code));
	return url.href;
}
export function parseClassInviteSearch(search: string) {
	const codes = new URLSearchParams(search).getAll("code");
	return codes.length === 1
		? (codeSchema.safeParse(codes[0]).data ?? null)
		: null;
}

// Keep the invalid-link recovery route across authentication, too.
let fallback: string | null = null;
export function rememberInvite(search: string) {
	fallback = parseClassInviteSearch(search) ?? "";
	try {
		sessionStorage.setItem(pendingKey, fallback);
	} catch {
		/* Storage can be blocked in embedded browsers. */
	}
}
export function clearInvite() {
	fallback = null;
	try {
		sessionStorage.removeItem(pendingKey);
	} catch {
		/* Storage unavailable. */
	}
}
export function takeInvite() {
	let code = fallback;
	try {
		code ??= sessionStorage.getItem(pendingKey);
	} catch {
		/* Use the in-memory value. */
	}
	if (code === null) return null;
	clearInvite();
	const valid = codeSchema.safeParse(code).data;
	return valid
		? CLASS_JOIN_PATH + "?" + new URLSearchParams({ code: valid })
		: CLASS_JOIN_PATH;
}
