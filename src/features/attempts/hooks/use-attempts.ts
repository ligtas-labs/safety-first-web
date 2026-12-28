import { useQuery } from "@tanstack/react-query";
import { getAttempt, listAttempts } from "../api/attempts";
import type { AttemptPage } from "../types/attempts";
export function useAttemptHistory(accountId: string, page: AttemptPage) {
	return useQuery({
		queryKey: ["attempts", accountId, "list", page.offset, page.limit],
		queryFn: ({ signal }) => listAttempts(page, signal),
		retry: false,
	});
}
export function useAttemptDetail(accountId: string, id: string) {
	return useQuery({
		queryKey: ["attempts", accountId, "detail", id],
		queryFn: ({ signal }) => getAttempt(id, signal),
		retry: false,
	});
}
