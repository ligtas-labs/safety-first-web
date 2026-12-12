import { Toast } from "@base-ui/react/toast";
import { X } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

const manager = Toast.createToastManager();

export function notify(message: string, type: "success" | "error" = "success") {
	manager.add({ title: message, type });
}

export function notifyError(error: string | Error) {
	notify(typeof error === "string" ? error : error.message, "error");
}

export function useErrorToast(message?: string) {
	const lastMessage = useRef<string | undefined>(undefined);
	useEffect(() => {
		if (message && message !== lastMessage.current) notifyError(message);
		lastMessage.current = message;
	}, [message]);
}

export function Notifications({ children }: { children: React.ReactNode }) {
	return (
		<Toast.Provider toastManager={manager} timeout={6000}>
			{children}
			<ToastList />
		</Toast.Provider>
	);
}

function ToastList() {
	const { toasts } = Toast.useToastManager();
	const [container, setContainer] = useState<HTMLDialogElement | null>(null);
	const hasToasts = toasts.length > 0;
	useLayoutEffect(() => {
		if (!hasToasts) {
			setContainer(null);
			return;
		}
		const updateContainer = () => {
			setContainer(
				Array.from(
					document.querySelectorAll<HTMLDialogElement>("dialog:modal"),
				).at(-1) ?? null,
			);
		};
		updateContainer();
		const observer = new MutationObserver(updateContainer);
		observer.observe(document.body, {
			subtree: true,
			attributes: true,
			attributeFilter: ["open"],
		});
		return () => observer.disconnect();
	}, [hasToasts]);
	return (
		<Toast.Portal container={container ?? undefined}>
			<Toast.Viewport className="pointer-events-none fixed inset-x-3 top-4 z-[100] ml-auto flex max-w-sm flex-col gap-2 sm:right-6 lg:top-auto lg:bottom-4 lg:flex-col-reverse">
				{toasts.map((toast) => (
					<Toast.Root
						key={toast.id}
						toast={toast}
						className="pointer-events-auto flex items-center gap-3 rounded-lg border border-border bg-popover px-4 py-3 text-popover-foreground shadow-lg"
					>
						<Toast.Title
							render={<div />}
							className={
								toast.type === "error"
									? "flex-1 text-sm font-normal text-destructive"
									: "flex-1 text-sm font-normal"
							}
						/>
						<Toast.Close
							aria-label="Dismiss toast"
							className="grid size-8 shrink-0 place-items-center rounded focus-visible:ring-2"
						>
							<X size={16} aria-hidden="true" />
						</Toast.Close>
					</Toast.Root>
				))}
			</Toast.Viewport>
		</Toast.Portal>
	);
}
