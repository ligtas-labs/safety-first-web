import { createAuthClient } from "@neon/auth";
import { BetterAuthReactAdapter } from "@neon/auth/react/adapters";

const url = import.meta.env.VITE_NEON_AUTH_URL;
export const auth = url
	? createAuthClient(url, { adapter: BetterAuthReactAdapter() })
	: undefined;

export class ApiError extends Error {
	readonly status: number;
	readonly retryAfter?: number;
	constructor(status: number, retryAfter?: number, detail?: string) {
		super(
			detail ??
				(status === 429
					? retryAfter
						? `Too many requests. Try again in ${retryAfter} ${retryAfter === 1 ? "second" : "seconds"}.`
						: "Too many requests. Wait a moment and try again."
					: status === 401
						? "Please sign in again."
						: status === 403
							? "You do not have access to this action."
							: status === 409
								? "Your account already has a different membership or this request has changed."
								: status === 400
									? "Check your details or code and try again."
									: "The service is unavailable. Try again."),
		);
		this.status = status;
		this.retryAfter = retryAfter;
	}
}

const rateLimitUntil = new Map<string, number>();

function retrySeconds(header: string | null) {
	if (!header) return undefined;
	const seconds = /^\d+$/.test(header)
		? Number(header)
		: Math.ceil((Date.parse(header) - Date.now()) / 1000);
	return Number.isSafeInteger(seconds) ? Math.max(1, seconds) : undefined;
}

export async function api<T>(
	path: string,
	method = "GET",
	body?: unknown,
	signal?: AbortSignal,
): Promise<T> {
	const session = await auth?.getSession();
	const token = session?.data?.session?.token;
	if (!token) throw new ApiError(401);
	const accountId = session.data?.user?.id;
	const endpoint = `${accountId}:${method}:${path.split("?")[0]}`;
	const now = Date.now();
	for (const [key, until] of rateLimitUntil) {
		if (until <= now) rateLimitUntil.delete(key);
	}
	const until = rateLimitUntil.get(endpoint);
	if (until !== undefined)
		throw new ApiError(429, Math.ceil((until - now) / 1000));
	const response = await fetch(
		`${import.meta.env.VITE_API_BASE_URL ?? ""}/api/${path}`,
		{
			method,
			signal,
			headers: {
				Authorization: `Bearer ${token}`,
				...(body ? { "Content-Type": "application/json" } : {}),
			},
			body: body ? JSON.stringify(body) : undefined,
			cache: "no-store",
		},
	);
	if (!response.ok) {
		const delay =
			response.status === 429
				? retrySeconds(response.headers.get("Retry-After"))
				: undefined;
		if (delay !== undefined) {
			const deadline = Date.now() + delay * 1000;
			rateLimitUntil.set(
				endpoint,
				Math.max(rateLimitUntil.get(endpoint) ?? 0, deadline),
			);
		}
		const invitationUnavailable =
			response.status === 503 &&
			method === "POST" &&
			(path === "organization/invitations" ||
				/^organization\/[^/]+\/manager-invitations$/.test(path));
		const problem: unknown = invitationUnavailable
			? await response.json().catch(() => null)
			: null;
		const detail =
			problem &&
			typeof problem === "object" &&
			"detail" in problem &&
			typeof problem.detail === "string"
				? problem.detail
				: invitationUnavailable
					? "Invitation email is unavailable. Try again in a moment."
					: undefined;
		throw new ApiError(response.status, delay, detail);
	}
	const text = await response.text();
	return (text ? JSON.parse(text) : undefined) as T;
}

export function navigateOAuth(value: string) {
	const next = new URL(value);
	const neonOrigin = new URL(import.meta.env.VITE_NEON_AUTH_URL).origin;
	if (
		next.protocol !== "https:" ||
		(next.origin !== location.origin && next.origin !== neonOrigin)
	)
		throw new Error("Unexpected authorization return address.");
	location.assign(next.toString());
}
