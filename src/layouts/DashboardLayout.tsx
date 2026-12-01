import {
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
import {
	type ReactNode,
	type RefObject,
	useEffect,
	useRef,
	useState,
} from "react";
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
	{ path: "/classes", label: "Classes", icon: GraduationCap },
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
	path,
	children,
	account,
}: {
	teacher: boolean;
	path: string;
	children: ReactNode;
	account: (
		collapsed: boolean,
		container?: RefObject<HTMLDialogElement | null>,
	) => ReactNode;
}) {
	const [collapsed, setCollapsed] = useState(() => {
		try {
			return localStorage.getItem("safety-first-sidebar-collapsed") === "true";
		} catch {
			return false;
		}
	});
	const drawer = useRef<HTMLDialogElement>(null);
	const trigger = useRef<HTMLButtonElement>(null);
	useEffect(() => {
		if (drawer.current?.open) drawer.current.close();
	}, []);
	const pages = teacher ? teacherPages : studentPages;
	function links(rail: boolean) {
		return (
			<nav aria-label="Dashboard navigation" className="grid gap-1">
				{pages.map(({ path: href, label, icon: Icon }) => {
					const active =
						path === href ||
						(href === "/classes" && path.startsWith("/classes/"));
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
							className={`flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-medium hover:bg-sidebar-accent focus-visible:outline-2 focus-visible:outline-sidebar-ring ${active ? "bg-sidebar-accent font-semibold" : ""} ${rail ? "justify-center" : ""}`}
						>
							<Icon size={20} aria-hidden="true" />
							{!rail && label}
						</a>
					);
				})}
			</nav>
		);
	}
	return (
		<div className="min-h-svh bg-background lg:flex">
			<aside
				className={`sticky top-0 hidden h-svh shrink-0 flex-col gap-4 overflow-y-auto border-r border-sidebar-border bg-sidebar p-3 text-sidebar-foreground lg:flex ${collapsed ? "w-18" : "w-60"}`}
			>
				<button
					type="button"
					aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
					aria-expanded={!collapsed}
					title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
					onClick={() => {
						const next = !collapsed;
						setCollapsed(next);
						try {
							localStorage.setItem(
								"safety-first-sidebar-collapsed",
								String(next),
							);
						} catch {
							// The sidebar still works when browser storage is unavailable.
						}
					}}
					className="grid min-h-12 place-items-center rounded-md hover:bg-sidebar-accent focus-visible:outline-2 focus-visible:outline-sidebar-ring"
				>
					{collapsed ? (
						<img
							src="/safety-first-icon.png"
							alt="Safety First"
							width={40}
							height={40}
						/>
					) : (
						<BrandLogo className="w-38" />
					)}
				</button>
				{links(collapsed)}
				<div className="mt-auto border-t border-sidebar-border pt-3">
					{account(collapsed)}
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
				{children}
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
