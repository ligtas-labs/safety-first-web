import { Eye, EyeOff } from "lucide-react";
import { ConfirmAction } from "@/components/shared/confirm-action";
import type { Course } from "../types/courses-types";

export function CoursePublicationAction({
	course,
	busy,
	onChange,
	compact = false,
}: {
	course: Course;
	busy: boolean;
	onChange: (course: Course) => void;
	compact?: boolean;
}) {
	const Icon = course.unpublished ? Eye : EyeOff;
	const label = course.unpublished ? "Publish course" : "Unpublish course";
	return (
		<ConfirmAction
			label={label}
			subject={course.title}
			description={
				course.unpublished
					? "Publishing makes this course available in My Courses so teachers can create class offerings."
					: "Unpublishing hides this course from teachers and preserves its class records. Active class offerings must end or be archived first."
			}
			disabled={busy}
			onConfirm={() => onChange(course)}
			compactTrigger={
				compact
					? {
							icon: <Icon size={16} aria-hidden="true" />,
							label: course.unpublished ? "Publish" : "Unpublish",
						}
					: undefined
			}
		/>
	);
}
