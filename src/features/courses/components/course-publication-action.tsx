import { ConfirmAction } from "@/components/shared/confirm-action";
import type { Course } from "../types/courses-types";

export function coursePublication(course: Course) {
	return {
		label: course.unpublished ? "Publish course" : "Unpublish course",
		description: course.unpublished
			? "Publishing makes this course available in My Courses so teachers can create class offerings."
			: "Unpublishing hides this course from teachers and preserves its class records. Active class offerings must end or be archived first.",
	};
}

export function CoursePublicationAction({
	course,
	busy,
	onChange,
}: {
	course: Course;
	busy: boolean;
	onChange: (course: Course) => void;
}) {
	return (
		<ConfirmAction
			{...coursePublication(course)}
			subject={course.title}
			disabled={busy}
			onConfirm={() => onChange(course)}
		/>
	);
}
