import { api } from "@/lib/auth-client";
import {
	type AttemptPage,
	detailSchema,
	historySchema,
} from "../types/attempts";

export async function listAttempts(
	{ offset, limit }: AttemptPage,
	signal: AbortSignal,
) {
	const response = await api<unknown>(
		`attempts?offset=${offset}&limit=${limit}`,
		"GET",
		undefined,
		signal,
	);
	return historySchema.parse(response);
}

export async function getAttempt(id: string, signal: AbortSignal) {
	const response = await api<unknown>(
		`attempts/${encodeURIComponent(id)}`,
		"GET",
		undefined,
		signal,
	);
	return detailSchema
		.refine((row) => row.attemptId.toLowerCase() === id.toLowerCase())
		.parse(response);
}
