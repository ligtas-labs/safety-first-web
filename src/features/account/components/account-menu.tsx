import { Menu } from "@base-ui/react/menu";
import { Building2, ChevronRight, LogOut, Settings } from "lucide-react";
import type { RefObject } from "react";
import { Badge } from "@/components/ui";
import { navigate } from "@/lib/client-navigation";
import { AccountAvatar } from "./account-avatar";

export function AccountMenu({
	name,
	organizationName,
	canManageOrganization,
	email,
	active,
	role,
	collapsed,
	container,
	closeContainer,
	busy,
	onSignOut,
}: {
	name: string;
	organizationName?: string;
	canManageOrganization?: boolean;
	email?: string;
	active: boolean;
	role?: string;
	collapsed?: boolean;
	container?: RefObject<HTMLElement | null>;
	closeContainer?: () => void;
	busy: boolean;
	onSignOut: () => void;
}) {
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
				<AccountAvatar name={name} size={collapsed ? "large" : "small"} />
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
					<Menu.Popup className="account-popover w-80 max-w-[calc(100vw-1.5rem)] rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-lg">
						<p className="px-3 pt-2 text-xs font-semibold text-muted-foreground">
							Account
						</p>
						<div className="flex items-start gap-3 border-b border-border px-3 py-3">
							<AccountAvatar name={name} size="small" />
							<div className="min-w-0">
								<p className="break-words text-sm font-semibold">{name}</p>
								{email && (
									<p className="break-all text-sm text-muted-foreground">
										{email}
									</p>
								)}
								{role && (
									<Badge variant="secondary" className="mt-2">
										{role}
									</Badge>
								)}
							</div>
						</div>
						{organizationName && (
							<div className="border-b border-border px-1 py-2">
								<p className="px-2 pb-1 text-xs font-semibold text-muted-foreground">
									Organization
								</p>
								{active && canManageOrganization ? (
									<Menu.Item
										className={item}
										onClick={() => {
											closeContainer?.();
											navigate("/organization/settings");
										}}
									>
										<Building2
											size={18}
											className="shrink-0"
											aria-hidden="true"
										/>
										<span
											className="min-w-0 flex-1 truncate"
											title={organizationName}
										>
											{organizationName}
										</span>
										<ChevronRight
											size={16}
											className="shrink-0"
											aria-hidden="true"
										/>
									</Menu.Item>
								) : (
									<p className="flex items-center gap-2 px-3 py-2 text-sm">
										<Building2
											size={18}
											className="shrink-0"
											aria-hidden="true"
										/>
										<span
											className="min-w-0 flex-1 truncate"
											title={organizationName}
										>
											{organizationName}
										</span>
									</p>
								)}
							</div>
						)}
						{active && (
							<Menu.Item
								className={item}
								onClick={() => {
									closeContainer?.();
									navigate("/account/settings");
								}}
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
