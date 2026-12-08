import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/contexts/auth-context";
import { getOrganizations } from "../api/organizations-api";

export function useOrganizations(enabled: boolean) {
	const accountId = useAuth().user?.id;
	return useQuery({
		queryKey: accountId ? ["organizations", accountId] : ["organizations"],
		queryFn: () => getOrganizations(),
		enabled,
	});
}
