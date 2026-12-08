import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/contexts/auth-context";
import { getAccount } from "../api/account-api";

export function useAccount(enabled: boolean) {
	const accountId = useAuth().user?.id;
	return useQuery({
		queryKey: accountId ? ["account", accountId] : ["account"],
		queryFn: () => getAccount(),
		enabled,
	});
}
