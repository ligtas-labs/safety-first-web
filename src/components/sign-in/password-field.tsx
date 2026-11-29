import { Eye, EyeOff } from "lucide-react";
import { type ReactNode, useState } from "react";
import { Button, Input } from "@/components/ui";
import { AuthFieldError } from "./auth-field-error";

export function PasswordField({
	current,
	action,
	value,
	onChange,
	onBlur,
	error,
}: {
	current: boolean;
	action?: ReactNode;
	value: string;
	onChange: (value: string) => void;
	onBlur: () => void;
	error?: string;
}) {
	const [visible, setVisible] = useState(false);
	return (
		<div className="password-field">
			<label htmlFor="auth-password">Password</label>
			<div className="password-control">
				<Input
					id="auth-password"
					className="aria-invalid:border-red-700!"
					name="password"
					type={visible ? "text" : "password"}
					value={value}
					onChange={(event) => onChange(event.target.value)}
					onBlur={onBlur}
					aria-invalid={error ? true : undefined}
					aria-describedby={error ? "auth-password-error" : undefined}
					required
					minLength={current ? undefined : 8}
					autoComplete={current ? "current-password" : "new-password"}
				/>
				<Button
					type="button"
					variant="ghost"
					className="password-reveal"
					aria-label={visible ? "Hide password" : "Show password"}
					onClick={() => setVisible(!visible)}
				>
					{visible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
				</Button>
			</div>
			<AuthFieldError id="auth-password" error={error} />
			{action && <div className="password-recovery">{action}</div>}
		</div>
	);
}
