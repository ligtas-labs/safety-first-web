import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { Button, Input } from "@/components/ui";

export function PasswordField({ current }: { current: boolean }) {
	const [visible, setVisible] = useState(false);
	return (
		<div className="password-field">
			<label htmlFor="auth-password">Password</label>
			<div className="password-control">
				<Input
					id="auth-password"
					name="password"
					type={visible ? "text" : "password"}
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
		</div>
	);
}
