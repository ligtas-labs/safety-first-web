import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/contexts/auth-context";
import { getOrganizationDetails } from "../api/organizations-api";

export function useOrganizationDetails(enabled: boolean) {
	const accountId = useAuth().user?.id;
	return useQuery({
		queryKey: accountId
			? ["organization-details", accountId]
			: ["organization-details"],
		queryFn: () => getOrganizationDetails(),
		enabled,
	});
}
