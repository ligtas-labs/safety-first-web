import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/contexts/auth-context";
import { getCourses } from "../api/courses-api";

export function useCourses(enabled: boolean, isManager: boolean) {
	const accountId = useAuth().user?.id;
	return useQuery({
		queryKey: accountId
			? ["courses", accountId, { includeUnpublished: isManager }]
			: ["courses", { includeUnpublished: isManager }],
		queryFn: () => getCourses(isManager),
		enabled,
	});
}
