import { Menu } from "@base-ui/react/menu";
import { Building2, LogOut, Settings } from "lucide-react";
import { navigate } from "@/lib/client-navigation";

export function AccountMenu({
	name,
	active,
	isManager,
	busy,
	onSignOut,
}: {
	name: string;
	active: boolean;
	isManager: boolean;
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
		"flex min-h-11 cursor-pointer items-center gap-2 rounded-md px-3 text-sm outline-none data-highlighted:bg-slate-100";
	return (
		<Menu.Root>
			<Menu.Trigger
				aria-label="Account menu"
				disabled={busy}
				className="grid size-11 shrink-0 place-items-center rounded-full bg-[#0b2545] text-sm font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
			>
				{initials}
			</Menu.Trigger>
			<Menu.Portal>
				<Menu.Positioner align="end" sideOffset={8} className="z-50">
					<Menu.Popup className="min-w-52 rounded-lg border border-slate-200 bg-white p-1 text-slate-900 shadow-lg">
						{active && (
							<Menu.Item
								className={item}
								onClick={() => navigate("/account/settings")}
							>
								<Settings size={16} aria-hidden="true" />
								Account settings
							</Menu.Item>
						)}
						{isManager && (
							<Menu.Item
								className={item}
								onClick={() => navigate("/organization/settings")}
							>
								<Building2 size={16} aria-hidden="true" />
								Organization management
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
