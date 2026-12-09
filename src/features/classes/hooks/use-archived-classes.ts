import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/contexts/auth-context";
import { getArchivedClasses } from "../api/classes-api";

export function useArchivedClasses(enabled: boolean) {
	const accountId = useAuth().user?.id;
	return useQuery({
		queryKey: accountId ? ["archivedClasses", accountId] : ["archivedClasses"],
		queryFn: async () =>
			(await getArchivedClasses()).map((classroom) => ({
				...classroom,
				archived: true,
			})),
		enabled,
	});
}
