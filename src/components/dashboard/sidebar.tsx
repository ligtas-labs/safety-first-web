import {
	BookOpen,
	Building2,
	ClipboardList,
	FileCheck,
	GraduationCap,
	House,
	Layers,
	Menu,
	PanelLeftClose,
	PanelLeftOpen,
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
import { BrandLogo } from "@/components/branding";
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

export function Sidebar({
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
							className={`flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-medium hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-amber-300 ${active ? "bg-amber-300 text-[#0b2545] hover:bg-amber-300" : ""} ${rail ? "justify-center" : ""}`}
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
		<div className="min-h-svh bg-slate-50 md:flex">
			<aside
				className={`sticky top-0 hidden h-svh shrink-0 flex-col gap-4 overflow-y-auto bg-[#0b2545] p-3 text-white md:flex ${collapsed ? "w-18" : "w-60"}`}
			>
				<a
					href="/dashboard"
					aria-label="Safety First overview"
					onClick={(e) => {
						if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
						e.preventDefault();
						navigate("/dashboard");
					}}
					className="grid h-12 place-items-center"
				>
					{collapsed ? (
						<img
							src="/safety-first-icon.svg"
							alt="Safety First"
							width={40}
							height={40}
						/>
					) : (
						<BrandLogo className="h-auto w-38" />
					)}
				</a>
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
					className="grid min-h-11 place-items-center rounded-md hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-amber-300"
				>
					{collapsed ? (
						<PanelLeftOpen size={20} />
					) : (
						<PanelLeftClose size={20} />
					)}
				</button>
				{links(collapsed)}
				<div className="mt-auto border-t border-white/25 pt-3">
					{account(collapsed)}
				</div>
			</aside>
			<div className="min-w-0 flex-1">
				<header className="sticky top-0 z-10 flex items-center gap-4 bg-[#0b2545] px-4 py-2 text-white md:hidden">
					<button
						ref={trigger}
						type="button"
						aria-label="Open navigation"
						onClick={() => drawer.current?.showModal()}
						className="grid size-11 place-items-center rounded focus-visible:outline-2 focus-visible:outline-amber-300"
					>
						<Menu />
					</button>
					<BrandLogo className="h-auto w-32" />
				</header>
				{children}
			</div>
			<dialog
				ref={drawer}
				aria-label="Navigation"
				onClose={() => trigger.current?.focus()}
				className="fixed inset-y-0 left-0 m-0 h-svh max-h-none w-72 max-w-[90vw] bg-[#0b2545] p-4 text-white backdrop:bg-black/50"
			>
				<div className="flex min-h-full flex-col gap-4">
					<div className="flex items-center justify-between">
						<BrandLogo className="h-auto w-36" />
						<button
							type="button"
							aria-label="Close navigation"
							onClick={() => drawer.current?.close()}
							className="grid size-11 place-items-center rounded focus-visible:outline-2 focus-visible:outline-amber-300"
						>
							<X />
						</button>
					</div>
					{links(false)}
					<div className="mt-auto border-t border-white/25 pt-3">
						{account(false, drawer)}
					</div>
				</div>
			</dialog>
		</div>
	);
}
