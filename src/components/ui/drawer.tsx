import { Drawer as DrawerPrimitive } from "@base-ui/react/drawer";
import type { ComponentProps } from "react";

export const Drawer = DrawerPrimitive.Root;

export function DrawerContent({
	children,
	className,
	direction = "down",
	container,
	...props
}: ComponentProps<typeof DrawerPrimitive.Popup> & {
	direction?: "down" | "left";
	container?: HTMLElement | null;
}) {
	return (
		<DrawerPrimitive.Portal container={container}>
			<DrawerPrimitive.Backdrop className="drawer-backdrop" />
			<DrawerPrimitive.Viewport
				className="drawer-viewport"
				data-direction={direction}
			>
				<DrawerPrimitive.Popup
					{...props}
					className={`drawer-panel ${className ?? ""}`}
					data-direction={direction}
				>
					{direction === "down" && (
						<div className="drawer-handle" aria-hidden="true" />
					)}
					{children}
				</DrawerPrimitive.Popup>
			</DrawerPrimitive.Viewport>
		</DrawerPrimitive.Portal>
	);
}
