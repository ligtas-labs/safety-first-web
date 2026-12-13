import { Eye, EyeOff } from "lucide-react";
import { type ReactNode, useState } from "react";
import { Button, Input } from "@/components/ui";
import { AuthFieldError } from "./auth-field-error";

export function PasswordField({
	current,
	confirmation = false,
	confirmationLabel = "Confirm password",
	action,
	value,
	onChange,
	onBlur,
	error,
}: {
	current: boolean;
	confirmation?: boolean;
	confirmationLabel?: string;
	action?: ReactNode;
	value: string;
	onChange: (value: string) => void;
	onBlur: () => void;
	error?: string;
}) {
	const [visible, setVisible] = useState(false);
	const id = confirmation ? "auth-confirm-password" : "auth-password";
	const label = confirmation ? confirmationLabel : "Password";
	return (
		<div className="password-field">
			<label htmlFor={id}>{label}</label>
			<div className="password-control">
				<Input
					id={id}
					className="aria-invalid:border-red-700!"
					name={confirmation ? "confirmPassword" : "password"}
					type={visible ? "text" : "password"}
					value={value}
					onChange={(event) => onChange(event.target.value)}
					onBlur={onBlur}
					aria-invalid={error ? true : undefined}
					aria-describedby={error ? `${id}-error` : undefined}
					required
					minLength={current ? undefined : 8}
					autoComplete={current ? "current-password" : "new-password"}
				/>
				<Button
					type="button"
					variant="ghost"
					className="password-reveal"
					aria-label={`${visible ? "Hide" : "Show"} ${label.toLowerCase()}`}
					onClick={() => setVisible(!visible)}
				>
					{visible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
				</Button>
			</div>
			<AuthFieldError id={id} error={error} />
			{action && <div className="password-recovery">{action}</div>}
		</div>
	);
}
