import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { notify, notifyError } from "@/components/shared/notifications";
import { useAuth } from "@/contexts/auth-context";
import { api } from "@/lib/auth-client";

export type TeacherCourseOption = {
	id: string;
	title: string;
	code?: string | null;
	unpublished: boolean;
	assigned: boolean;
};

export function useTeacherCourses(teacherId: string) {
	const queryClient = useQueryClient();
	const subject = useAuth().user?.id;
	const queryKey = ["teacher-course-assignments", subject, teacherId];
	const path = `organization/members/${teacherId}/courses`;

	const courses = useQuery({
		queryKey,
		queryFn: ({ signal }) =>
			api<TeacherCourseOption[]>(path, "GET", undefined, signal),
	});
	const save = useMutation({
		mutationFn: (courseIds: string[]) => api(path, "PUT", { courseIds }),
		onSuccess: () => {
			notify("Course assignments saved.");
			return queryClient.invalidateQueries({ queryKey });
		},
		onError: notifyError,
	});

	return { courses, save };
}
