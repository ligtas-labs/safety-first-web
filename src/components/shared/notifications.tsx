import { Toast } from "@base-ui/react/toast";
import { X } from "lucide-react";

const manager = Toast.createToastManager();

export function notify(message: string, type: "success" | "error" = "success") {
	manager.add({ title: message, type });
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
	return (
		<Toast.Portal>
			<Toast.Viewport className="pointer-events-none fixed inset-x-3 top-4 z-[100] ml-auto flex max-w-sm flex-col gap-2 sm:right-6 lg:top-auto lg:bottom-4 lg:flex-col-reverse">
				{toasts.map((toast) => (
					<Toast.Root
						key={toast.id}
						toast={toast}
						className="pointer-events-auto flex items-center gap-3 rounded-lg border border-border bg-popover px-4 py-3 text-popover-foreground shadow-lg"
					>
						<Toast.Title
							className={
								toast.type === "error"
									? "flex-1 text-sm text-destructive"
									: "flex-1 text-sm"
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
