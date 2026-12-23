import {
	BookOpen,
	Building2,
	ClipboardList,
	FileCheck,
	GraduationCap,
	House,
	Layers,
	Mail,
	Menu,
	TrendingUp,
	Users,
	X,
} from "lucide-react";
import { type ReactNode, type RefObject, useRef, useState } from "react";
import { BrandLogo } from "@/components/shared/branding";
import { Drawer, DrawerContent } from "@/components/ui/drawer";
import { navigate } from "@/lib/client-navigation";

const overview = { path: "/dashboard", label: "Overview", icon: House };
const modules = {
	path: "/modules",
	label: "Modules",
	icon: Layers,
	placeholder: true,
};
export const teacherPages = [
	overview,

	{ path: "/courses", label: "My Courses", icon: BookOpen },
	{ path: "/classes", label: "My Classes", icon: GraduationCap },

	{ path: "/organization/settings", label: "Organization", icon: Building2 },
	{ path: "/students", label: "Students", icon: Users },
	modules,
	{
		path: "/assignments",
		label: "Assignments",
		icon: ClipboardList,
		placeholder: true,
	},
	{
		path: "/submissions",
		label: "Submissions",
		icon: FileCheck,
		placeholder: true,
	},
];
export const studentPages = [
	overview,
	{ path: "/classes", label: "My Classes", icon: GraduationCap },

	modules,
	{
		path: "/training-manuals",
		label: "Training Manuals",
		icon: BookOpen,
		placeholder: true,
	},
	{
		path: "/assignments",
		label: "My Assignments",
		icon: ClipboardList,
		placeholder: true,
	},
	{
		path: "/progress",
		label: "My Progress",
		icon: TrendingUp,
	},
];

export function DashboardLayout({
	teacher,
	platformAdmin = false,
	organizationManager = false,
	path,
	children,
	classesPanel,
	activeSheet,
	onToggleClasses,
	account,
}: {
	teacher: boolean;
	platformAdmin?: boolean;
	organizationManager?: boolean;
	path: string;
	children: ReactNode;
	classesPanel?: ReactNode;
	onToggleClasses?: (path: "/classes" | "/courses") => void;
	activeSheet?: "/classes" | "/courses" | null;
	account: (
		collapsed: boolean,
		container?: RefObject<HTMLElement | null>,
		closeContainer?: () => void,
	) => ReactNode;
}) {
	const drawer = useRef<HTMLDivElement>(null);
	const trigger = useRef<HTMLButtonElement>(null);
	const [drawerOpen, setDrawerOpen] = useState(false);
	const closeDrawer = () => setDrawerOpen(false);
	const pages = platformAdmin
		? [
				{
					path: "/organizations",
					label: "Organization Management",
					icon: Building2,
				},
				{ path: "/invitations", label: "Invitations", icon: Mail },
			]
		: organizationManager
			? [
					overview,
					{ path: "/courses", label: "Course Catalog", icon: BookOpen },
					{
						path: "/organization/users",
						label: "User Management",
						icon: Users,
					},
					{
						path: "/organization/requests",
						label: "Requests",
						icon: ClipboardList,
					},
				]
			: teacher
				? teacherPages.filter(({ path }) => path !== "/organization/settings")
				: studentPages;
	function links(rail: boolean) {
		return (
			<nav aria-label="Dashboard navigation" className="grid gap-1">
				{pages.map(({ path: href, label, icon: Icon }) => {
					const active =
						path === href ||
						(href === "/progress" && path.startsWith("/progress/attempts/")) ||
						(href === "/classes" && path.startsWith("/classes/"));
					const workspaceLink =
						!organizationManager &&
						(href === "/classes" || href === "/courses");
					if (workspaceLink && !onToggleClasses) return null;
					if (workspaceLink && rail) {
						return (
							<button
								key={href}
								type="button"
								className="dashboard-nav-item"
								aria-expanded={activeSheet === href}
								aria-controls={
									activeSheet === href ? "classes-sheet" : undefined
								}
								onClick={() => {
									closeDrawer();
									onToggleClasses?.(href);
								}}
							>
								<Icon size={rail ? 25 : 22} aria-hidden="true" />
								<span>{label}</span>
							</button>
						);
					}
					return (
						<a
							key={href}
							href={href}
							title={rail ? label : undefined}
							aria-label={label}
							aria-current={active ? "page" : undefined}
							onClick={(event) => {
								if (
									event.metaKey ||
									event.ctrlKey ||
									event.shiftKey ||
									event.altKey
								)
									return;
								event.preventDefault();
								if (drawerOpen) closeDrawer();
								if (teacher && workspaceLink) onToggleClasses?.(href);
								else navigate(href);
							}}
							className="dashboard-nav-item"
						>
							<Icon size={rail ? 25 : 22} aria-hidden="true" />
							{platformAdmin && href === "/organizations" ? (
								<span>
									Organization
									<br />
									Management
								</span>
							) : (
								<span>{label}</span>
							)}
						</a>
					);
				})}
			</nav>
		);
	}
	return (
		<div className="min-h-svh bg-background lg:flex">
			<aside className="dashboard-rail">
				<div className="dashboard-rail-brand">
					<svg width="0" height="0" aria-hidden="true" className="absolute">
						<defs>
							<clipPath
								id="dashboard-brand-clip"
								clipPathUnits="objectBoundingBox"
							>
								{/* Trace the hard hat and book in the original 1254 × 1254 PNG. */}
								<path
									transform="scale(0.000797448)"
									d="M336 551C337 441 398 350 489 310Q494 307 495 313L539 477Q541 485 548 485H568Q576 485 575 477L541 290C535 254 553 240 588 239Q627 236 666 239C701 240 719 255 712 290L678 477Q677 485 686 485H706Q713 485 715 477L759 313Q760 307 765 310C856 350 916 441 916 551H930C956 551 975 569 975 593S956 634 932 634H322C298 634 279 616 279 593S298 551 322 551ZM290 704Q290 689 302 684C426 651 564 704 607 745Q620 758 620 774V995C555 935 441 887 306 919Q290 923 290 902ZM964 704Q964 689 952 684C828 651 690 704 647 745Q635 758 635 774V995C700 935 813 887 948 919Q964 923 964 902Z"
								/>
							</clipPath>
						</defs>
					</svg>
					<img
						src="/safety-first-icon.png"
						alt="Safety First"
						width={112}
						height={112}
					/>
				</div>
				{links(true)}
				<div className="mt-auto border-t border-sidebar-border pt-3">
					{account(true)}
				</div>
			</aside>
			<div className="min-w-0 flex-1">
				<header className="sticky top-0 z-10 flex items-center gap-3 border-b border-sidebar-border bg-sidebar px-3 py-2 text-sidebar-foreground lg:hidden">
					<button
						ref={trigger}
						type="button"
						aria-label="Open navigation"
						onClick={() => setDrawerOpen(true)}
						className="grid size-11 place-items-center rounded focus-visible:outline-2 focus-visible:outline-sidebar-ring"
					>
						<Menu />
					</button>
					<BrandLogo className="w-32" />
				</header>
				<div className="dashboard-content-layout">
					{classesPanel}
					<div className="min-w-0 flex-1">{children}</div>
				</div>
			</div>
			<Drawer
				open={drawerOpen}
				swipeDirection="left"
				onOpenChange={setDrawerOpen}
			>
				<DrawerContent
					ref={drawer}
					direction="left"
					finalFocus={trigger}
					aria-label="Navigation"
					container={document.querySelector<HTMLElement>(".app-shell")}
					className="h-dvh w-72 max-w-[90vw] overflow-y-auto bg-sidebar p-layout-lg text-sidebar-foreground"
				>
					<div className="flex min-h-full flex-col gap-4">
						<div className="flex items-center justify-between">
							<BrandLogo className="w-36" />
							<button
								type="button"
								aria-label="Close navigation"
								onClick={closeDrawer}
								className="grid size-11 place-items-center rounded focus-visible:outline-2 focus-visible:outline-sidebar-ring"
							>
								<X />
							</button>
						</div>
						{links(false)}
						<div className="mt-auto border-t border-sidebar-border pt-3">
							{account(false, drawer, closeDrawer)}
						</div>
					</div>
				</DrawerContent>
			</Drawer>
		</div>
	);
}
