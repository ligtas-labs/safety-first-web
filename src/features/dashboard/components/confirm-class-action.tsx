import { useId, useRef } from "react";
import { Button } from "@/components/ui";

export function ConfirmClassAction({
	label,
	description,
	onConfirm,
	disabled,
	subject,
}: {
	label: string;
	description: string;
	onConfirm: () => void;
	disabled?: boolean;
	subject?: string;
}) {
	const dialog = useRef<HTMLDialogElement>(null);
	const title = useId();
	const details = useId();
	return (
		<>
			<Button
				type="button"
				variant="outline"
				disabled={disabled}
				aria-label={subject ? `${label} for ${subject}` : undefined}
				onClick={() => dialog.current?.showModal()}
			>
				{label}
			</Button>
			<dialog
				ref={dialog}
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
					<Button
						type="button"
						variant="outline"
						onClick={() => dialog.current?.close()}
					>
						Cancel
					</Button>
					<Button
						type="button"
						disabled={disabled}
						onClick={() => {
							dialog.current?.close();
							onConfirm();
						}}
					>
						{label}
					</Button>
				</div>
			</dialog>
		</>
	);
}
