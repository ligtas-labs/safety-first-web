import {
	Archive,
	BookOpen,
	Building2,
	ClipboardList,
	FileCheck,
	GraduationCap,
	House,
	Layers,
	Menu,
	TrendingUp,
	Users,
	X,
} from "lucide-react";
import { type ReactNode, type RefObject, useEffect, useRef } from "react";
import { BrandLogo } from "@/components/shared/branding";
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
	{ path: "/archived-classes", label: "Archived classes", icon: Archive },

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
		placeholder: true,
	},
];

export function DashboardLayout({
	teacher,
	isManager,
	path,
	children,
	classesPanel,
	onToggleClasses,
	account,
}: {
	teacher: boolean;
	isManager: boolean;
	path: string;
	children: ReactNode;
	classesPanel?: ReactNode;
	onToggleClasses?: () => void;
	account: (
		collapsed: boolean,
		container?: RefObject<HTMLDialogElement | null>,
	) => ReactNode;
}) {
	const drawer = useRef<HTMLDialogElement>(null);
	const trigger = useRef<HTMLButtonElement>(null);
	useEffect(() => {
		if (drawer.current?.open) drawer.current.close();
	}, []);
	const pages = teacher
		? teacherPages.filter(
				({ path }) => isManager || path !== "/organization/settings",
			)
		: studentPages;
	function links(rail: boolean) {
		return (
			<nav aria-label="Dashboard navigation" className="grid gap-1">
				{pages.map(({ path: href, label, icon: Icon }) => {
					const active =
						path === href ||
						(href === "/classes" && path.startsWith("/classes/"));
					if (href === "/classes" || href === "/courses") {
						if (!onToggleClasses) return null;
						return (
							<button
								key={href}
								type="button"
								className="dashboard-nav-item"
								aria-expanded={Boolean(classesPanel)}
								aria-controls={classesPanel ? "classes-sheet" : undefined}
								onClick={() => {
									drawer.current?.close();
									onToggleClasses();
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
								if (drawer.current?.open) drawer.current.close();
								navigate(href);
							}}
							className="dashboard-nav-item"
						>
							<Icon size={rail ? 25 : 22} aria-hidden="true" />
							<span>{label}</span>
						</a>
					);
				})}
			</nav>
		);
	}
	return (
		<div className="min-h-svh bg-background lg:flex">
			<aside className="dashboard-rail">
				<img
					src="/safety-first-icon.png"
					alt="Safety First"
					width={48}
					height={48}
				/>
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
						onClick={() => drawer.current?.showModal()}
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
			<dialog
				ref={drawer}
				aria-label="Navigation"
				onClose={() => trigger.current?.focus()}
				className="fixed inset-y-0 left-0 m-0 h-svh max-h-none w-72 max-w-[90vw] overflow-y-auto bg-sidebar p-4 text-sidebar-foreground backdrop:bg-black/50"
			>
				<div className="flex min-h-full flex-col gap-4">
					<div className="flex items-center justify-between">
						<BrandLogo className="w-36" />
						<button
							type="button"
							aria-label="Close navigation"
							onClick={() => drawer.current?.close()}
							className="grid size-11 place-items-center rounded focus-visible:outline-2 focus-visible:outline-sidebar-ring"
						>
							<X />
						</button>
					</div>
					{links(false)}
					<div className="mt-auto border-t border-sidebar-border pt-3">
						{account(false, drawer)}
					</div>
				</div>
			</dialog>
		</div>
	);
}
