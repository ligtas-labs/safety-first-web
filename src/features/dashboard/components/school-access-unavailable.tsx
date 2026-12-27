import { LockKeyhole, LogOut } from "lucide-react";
import { BrandLogo } from "@/components/shared/branding/brand-logo";
import { Button } from "@/components/ui";

export function SchoolAccessUnavailable({
	schoolDisabled,
	signOut,
	signingOut,
}: {
	schoolDisabled: boolean;
	signOut: () => Promise<void>;
	signingOut: boolean;
}) {
	return (
		<main className="grid min-h-dvh place-items-center bg-muted/40 px-4 py-8 sm:px-6">
			<section
				aria-labelledby="school-access-title"
				className="w-full max-w-md rounded-2xl border border-border bg-background px-6 py-8 text-center shadow-sm sm:px-10 sm:py-10"
			>
				<BrandLogo className="mx-auto mb-8 w-36" />
				<div className="mx-auto mb-5 grid size-14 place-items-center rounded-full bg-amber-100 text-amber-900">
					<LockKeyhole aria-hidden="true" size={24} />
				</div>
				<h1
					id="school-access-title"
					className="text-2xl font-semibold tracking-tight"
				>
					{schoolDisabled
						? "Organization Access Unavailable"
						: "School Access Deactivated"}
				</h1>
				<p className="mt-3 text-sm leading-relaxed text-muted-foreground">
					{schoolDisabled
						? "Your organization’s access to Safety First has been disabled. Contact your organization moderator for more information."
						: "Your access to this school has been deactivated. Contact your organization moderator for help restoring access."}
				</p>
				<Button
					className="mt-7 w-full sm:w-auto"
					disabled={signingOut}
					onClick={signOut}
				>
					<LogOut aria-hidden="true" size={16} />
					{signingOut ? "Signing out…" : "Sign out"}
				</Button>
			</section>
		</main>
	);
}
