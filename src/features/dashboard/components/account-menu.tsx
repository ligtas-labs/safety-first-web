import { Menu } from "@base-ui/react/menu";
import { LogOut, Settings } from "lucide-react";
import type { RefObject } from "react";
import { navigate } from "@/lib/client-navigation";

export function AccountMenu({
	name,
	active,
	role,
	collapsed,
	container,
	busy,
	onSignOut,
}: {
	name: string;
	active: boolean;
	role?: string;
	collapsed?: boolean;
	container?: RefObject<HTMLDialogElement | null>;
	busy: boolean;
	onSignOut: () => void;
}) {
	const initials =
		name
			.trim()
			.split(/\s+/)
			.slice(0, 2)
			.map((word) => word[0])
			.join("")
			.toUpperCase() || "SF";
	const item =
		"flex min-h-11 cursor-pointer items-center gap-2 rounded-md px-3 text-sm outline-none data-highlighted:bg-sidebar-accent";
	return (
		<Menu.Root>
			<Menu.Trigger
				aria-label="Account menu"
				disabled={busy}
				title={collapsed ? name : undefined}
				className={`flex min-h-11 w-full items-center gap-2 rounded-md text-left outline-none focus-visible:ring-2 focus-visible:ring-ring ${collapsed ? "justify-center" : ""}`}
			>
				<span
					className={`grid shrink-0 place-items-center rounded-full border-2 border-slate-400 bg-slate-100 font-bold text-[#0b2545] ${collapsed ? "size-14 text-lg" : "size-11"}`}
				>
					{initials}
				</span>
				{!collapsed && (
					<span className="min-w-0">
						<span className="block truncate text-sm font-semibold">{name}</span>
						{role && (
							<span className="block text-xs capitalize opacity-80">
								{role}
							</span>
						)}
					</span>
				)}
			</Menu.Trigger>
			<Menu.Portal container={container}>
				<Menu.Positioner
					align="start"
					side={collapsed ? "right" : "top"}
					sideOffset={8}
					className="z-50"
				>
					<Menu.Popup className="min-w-52 rounded-lg border border-slate-200 bg-white p-1 text-slate-900 shadow-lg">
						{active && (
							<Menu.Item
								className={item}
								onClick={() => navigate("/account/settings")}
							>
								<Settings size={16} aria-hidden="true" />
								Profile
							</Menu.Item>
						)}
						<Menu.Item className={item} onClick={onSignOut}>
							<LogOut size={16} aria-hidden="true" />
							Sign out
						</Menu.Item>
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.Root>
	);
}
