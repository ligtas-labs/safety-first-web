import type { ComponentProps, Ref } from "react";
import { useEffect, useImperativeHandle, useRef, useState } from "react";
import { Drawer, DrawerContent } from "@/components/ui/drawer";
import { useMobileCatalog } from "@/hooks/use-mobile-catalog";

export type ResponsiveDialogHandle = {
	readonly element: HTMLElement | null;
	showModal: () => void;
	close: () => void;
};

export function ResponsiveDialog({
	ref,
	children,
	onClose,
	defaultOpen = false,
	...props
}: Pick<
	ComponentProps<"dialog">,
	"aria-labelledby" | "aria-describedby" | "children"
> & {
	ref?: Ref<ResponsiveDialogHandle>;
	onClose?: () => void;
	defaultOpen?: boolean;
}) {
	const mobile = useMobileCatalog();
	const native = useRef<HTMLDialogElement>(null);
	const popup = useRef<HTMLDivElement>(null);
	const [open, setOpen] = useState(defaultOpen);

	useEffect(() => {
		if (mobile || !open) return;
		const dialog = native.current;
		if (dialog && !dialog.open) dialog.showModal();
	}, [open, mobile]);

	function close() {
		if (native.current?.open) native.current.close();
		setOpen(false);
		onClose?.();
	}

	useImperativeHandle(ref, () => ({
		get element() {
			return native.current ?? popup.current;
		},
		showModal() {
			setOpen(true);
		},
		close,
	}));

	if (mobile) {
		return (
			<Drawer
				open={open}
				onOpenChange={(next) => {
					if (!next) close();
				}}
			>
				<DrawerContent
					{...props}
					ref={popup}
					container={document.querySelector<HTMLElement>(".app-shell")}
					className="class-dialog responsive-drawer"
				>
					{children}
				</DrawerContent>
			</Drawer>
		);
	}

	return (
		<dialog
			{...props}
			ref={native}
			className="class-dialog"
			onCancel={(event) => {
				event.preventDefault();
				close();
			}}
		>
			{children}
		</dialog>
	);
}
