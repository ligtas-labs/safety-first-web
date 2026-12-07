import { Menu } from "@base-ui/react/menu";
import { Ellipsis, Eye, EyeOff } from "lucide-react";
import { ConfirmAction } from "@/components/shared/confirm-action";
import { Button } from "@/components/ui";
import type { Course } from "../types/courses-types";

export function CoursePublicationAction({
	course,
	busy,
	onChange,
	compact = false,
	menu = false,
}: {
	course: Course;
	busy: boolean;
	onChange: (course: Course) => void;
	compact?: boolean;
	menu?: boolean;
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
			renderTrigger={
				menu
					? (open) => (
							<Menu.Root>
								<Menu.Trigger
									render={<Button type="button" variant="ghost" size="icon" />}
									aria-label={`More actions for ${course.title}`}
									title="More actions"
									disabled={busy}
								>
									<Ellipsis size={18} aria-hidden="true" />
								</Menu.Trigger>
								<Menu.Portal>
									<Menu.Positioner align="end" sideOffset={4} className="z-50">
										<Menu.Popup className="min-w-40 rounded-md border border-border bg-popover p-1 text-popover-foreground shadow-lg">
											<Menu.Item
												className="flex min-h-10 cursor-pointer items-center gap-2 rounded-sm px-3 text-sm outline-none data-highlighted:bg-accent"
												onClick={open}
											>
												<Icon size={16} aria-hidden="true" />
												{label}
											</Menu.Item>
										</Menu.Popup>
									</Menu.Positioner>
								</Menu.Portal>
							</Menu.Root>
						)
					: undefined
			}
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
