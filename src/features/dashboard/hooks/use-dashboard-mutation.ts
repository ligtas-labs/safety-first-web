import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/auth-context";
import type { ApiCommand } from "@/lib/api-command";
import { ApiError } from "@/lib/auth-client";

export function useDashboardMutation() {
	const cache = useQueryClient();
	const accountId = useAuth().user?.id;
	return useMutation({
		gcTime: 0,
		mutationFn: (command: ApiCommand) => command.run(),
		onSettled: (_result, error, command) => {
			if (
				error &&
				!(
					command.enrollmentDecision &&
					error instanceof ApiError &&
					[404, 409].includes(error.status)
				)
			)
				return;
			return Promise.all(
				command.invalidates.map((key) =>
					cache.invalidateQueries({
						queryKey: accountId ? [key, accountId] : [key],
					}),
				),
			);
		},
	});
}
