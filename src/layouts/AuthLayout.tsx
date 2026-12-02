import type { ReactNode } from "react";
import { BrandLogo } from "@/components/shared/branding";
import "./auth.css";

export function AuthLayout({ children }: { children: ReactNode }) {
	return (
		<div className="auth-layout">
			<aside className="auth-brand">
				<BrandLogo className="auth-logo" />
				<div className="auth-art" aria-hidden="true" />
				<div className="auth-brand-copy">
					<h2>Practice construction safety.</h2>
					<p>
						Safety First is designed for scenario practice on Android. Teachers
						can manage classes and approve enrollments on the web.
					</p>
				</div>
			</aside>
			<div className="auth-workspace">
				<div className="auth-form-column">{children}</div>
			</div>
		</div>
	);
}
