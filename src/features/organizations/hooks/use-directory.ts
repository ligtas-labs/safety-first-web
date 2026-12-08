import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/contexts/auth-context";
import { getDirectory } from "../api/organizations-api";

export function useDirectory(enabled: boolean) {
	const accountId = useAuth().user?.id;
	return useQuery({
		queryKey: accountId ? ["directory", accountId] : ["directory"],
		queryFn: () => getDirectory(),
		enabled,
	});
}
