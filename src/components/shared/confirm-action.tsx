import { type ReactNode, useId, useRef, useState } from "react";
import { Button } from "@/components/ui";

export function ConfirmAction({
	label,
	description,
	onConfirm,
	disabled,
	subject,
	compactTrigger,
	renderTrigger,
}: {
	label: string;
	description: string;
	onConfirm: () => void;
	disabled?: boolean;
	subject?: string;
	compactTrigger?: { icon: ReactNode; label: string };
	renderTrigger?: (open: () => void) => ReactNode;
}) {
	const dialog = useRef<HTMLDialogElement>(null);
	const [open, setOpen] = useState(false);
	const title = useId();
	const details = useId();

	function closeDialog() {
		dialog.current?.close();
		setOpen(false);
	}
	return (
		<>
			{renderTrigger ? (
				renderTrigger(() => setOpen(true))
			) : (
				<Button
					type="button"
					variant={compactTrigger ? "ghost" : "outline"}
					size={compactTrigger ? "sm" : "default"}
					title={compactTrigger?.label}
					disabled={disabled}
					aria-label={subject ? `${label} for ${subject}` : undefined}
					onClick={() => setOpen(true)}
				>
					{compactTrigger ? (
						<>
							{compactTrigger.icon}
							<span>{compactTrigger.label}</span>
						</>
					) : (
						label
					)}
				</Button>
			)}
			{open && (
				<dialog
					ref={(node) => {
						dialog.current = node;
						if (node && !node.open) node.showModal();
					}}
					onClose={() => setOpen(false)}
					className="class-dialog class-confirm-dialog"
					role="alertdialog"
					aria-labelledby={title}
					aria-describedby={details}
				>
					<h2 id={title} className="class-confirm-title">
						{subject ? `${label} for ${subject}` : label}?
					</h2>
					<p id={details} className="class-confirm-description">
						{description}
					</p>
					<div className="class-dialog-actions">
						<Button type="button" variant="outline" onClick={closeDialog}>
							Cancel
						</Button>
						<Button
							type="button"
							disabled={disabled}
							onClick={() => {
								closeDialog();
								onConfirm();
							}}
						>
							{label}
						</Button>
					</div>
				</dialog>
			)}
		</>
	);
}
