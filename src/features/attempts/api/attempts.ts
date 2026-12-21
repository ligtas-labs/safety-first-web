import type { OffsetPage } from "@/components/shared/offset-page";
import { api } from "@/lib/auth-client";
import type {
	AttemptDetail,
	AttemptPage,
	AttemptSummary,
} from "../types/attempts";
export function listAttempts(
	{ offset, limit }: AttemptPage,
	signal: AbortSignal,
) {
	return api<OffsetPage<AttemptSummary>>(
		`attempts?offset=${offset}&limit=${limit}`,
		"GET",
		undefined,
		signal,
	);
}
export function getAttempt(id: string, signal: AbortSignal) {
	return api<AttemptDetail>(
		`attempts/${encodeURIComponent(id)}`,
		"GET",
		undefined,
		signal,
	);
}
