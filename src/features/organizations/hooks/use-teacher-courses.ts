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
		refetchOnMount: "always",
		queryFn: ({ signal }) =>
			api<TeacherCourseOption[]>(path, "GET", undefined, signal),
	});
	const save = useMutation({
		mutationFn: (courseIds: string[]) => api(path, "PUT", { courseIds }),
		onSuccess: async () => {
			notify("Course assignments saved.");
			await Promise.all([
				queryClient.invalidateQueries({
					queryKey: ["teacher-course-assignments", subject],
				}),
				queryClient.invalidateQueries({
					queryKey: ["course-teachers", subject],
				}),
			]);
		},
		onError: notifyError,
	});

	return { courses, save };
}

export function useCourseTeachers(courseId: string) {
	const cache = useQueryClient();
	const subject = useAuth().user?.id;
	const path = `courses/${courseId}/teachers`;
	const teachers = useQuery({
		queryKey: ["course-teachers", subject, courseId],
		refetchOnMount: "always",
		queryFn: async ({ signal }) => {
			const members = await api<
				{ id: string; displayName: string; email: string; assigned: boolean }[]
			>(path, "GET", undefined, signal);
			return members.map(({ id, displayName, email, assigned }) => ({
				id,
				title: displayName,
				code: email,
				assigned,
				unpublished: false,
			}));
		},
	});
	const save = useMutation({
		mutationFn: (teacherIds: string[]) => api(path, "PUT", { teacherIds }),
		onSuccess: async () => {
			notify("Teacher assignments saved.");
			await Promise.all([
				cache.invalidateQueries({ queryKey: ["course-teachers", subject] }),
				cache.invalidateQueries({
					queryKey: ["teacher-course-assignments", subject],
				}),
			]);
		},
		onError: notifyError,
	});
	return { teachers, save };
}

export function useBulkCourseAssignment(teacherIds: string[]) {
	const cache = useQueryClient();
	const subject = useAuth().user?.id;
	const courses = useQuery({
		queryKey: ["bulk-course-options", subject],
		refetchOnMount: "always",
		queryFn: async ({ signal }) => {
			const list = await api<Omit<TeacherCourseOption, "assigned">[]>(
				"courses",
				"GET",
				undefined,
				signal,
			);
			return list.map((course) => ({ ...course, assigned: false }));
		},
	});
	const save = useMutation({
		mutationFn: (courseIds: string[]) =>
			api("organization/members/course-assignments", "POST", {
				teacherIds,
				courseIds,
			}),
		onSuccess: async () => {
			notify("Course assignments saved.");
			await Promise.all([
				cache.invalidateQueries({ queryKey: ["course-teachers", subject] }),
				cache.invalidateQueries({
					queryKey: ["teacher-course-assignments", subject],
				}),
			]);
		},
		onError: notifyError,
	});
	return { courses, save };
}
