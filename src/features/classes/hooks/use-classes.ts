import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/contexts/auth-context";
import { getClasses } from "../api/classes-api";

export function useClasses(enabled: boolean) {
	const accountId = useAuth().user?.id;
	return useQuery({
		queryKey: accountId ? ["classes", accountId] : ["classes"],
		queryFn: () => getClasses(),
		select: (rows) => rows.filter((row) => row.status !== "revoked"),
		enabled,
	});
}
