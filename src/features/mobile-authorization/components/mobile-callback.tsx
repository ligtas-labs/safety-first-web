import { useEffect, useState } from "react";
import { BrandLogo } from "@/components/shared/branding";
import { Button } from "@/components/ui";

export function MobileCallback() {
	const params = new URLSearchParams(location.search);
	const failure = params.get("error");
	const canOpen =
		location.protocol === "https:" &&
		/Android.*Chrome\//i.test(navigator.userAgent) &&
		params.has("state") &&
		(params.has("code") || failure === "access_denied");
	const [opening, setOpening] = useState(canOpen && !failure);

	useEffect(() => {
		if (!opening) return;
		const timer = window.setTimeout(() => setOpening(false), 1800);
		return () => window.clearTimeout(timer);
	}, [opening]);

	function openApp() {
		setOpening(true);
		// Android Chrome requires a user gesture for an explicit app retry.
		location.href = `intent://${location.host}${location.pathname}${location.search}#Intent;scheme=https;package=dev.ligtas.safetyfirst.authdebug;end`;
	}

	return (
		<div className="grid min-h-svh place-items-center bg-background p-4 sm:p-8">
			<section className="grid w-full max-w-md justify-items-center gap-5 rounded-xl border bg-card p-6 text-center sm:p-8">
				<BrandLogo className="h-auto w-48 max-w-full" />
				<div aria-live="polite" className="grid justify-items-center gap-3">
					{opening ? (
						<>
							<span
								aria-hidden="true"
								className="size-5 rounded-full border-2 border-amber-200 border-t-amber-700 motion-safe:animate-spin"
							/>
							<h1 className="text-xl font-semibold">Opening Safety First…</h1>
						</>
					) : (
						<>
							<h1 className="text-xl font-semibold">
								{failure === "access_denied"
									? "Sign-in was declined"
									: "Return to Safety First"}
							</h1>
							<p className="text-sm text-muted-foreground">
								Open the Safety First app from your Android home screen. If it
								asks you to sign in again, start there.
							</p>
						</>
					)}
				</div>
				{!opening && canOpen && (
					<>
						<Button type="button" onClick={openApp}>
							Open Safety First
						</Button>
						<details className="text-sm text-muted-foreground">
							<summary className="cursor-pointer">App link help</summary>
							<p className="mt-2">
								In Android settings, allow Safety First to open supported links.
							</p>
						</details>
					</>
				)}
			</section>
		</div>
	);
}
