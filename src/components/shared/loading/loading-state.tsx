import { BrandLogo } from "@/components/shared/branding";

export function LoadingState({
	message,
	inline = false,
}: {
	message: string;
	inline?: boolean;
}) {
	return (
		<div
			className={
				inline
					? "grid justify-items-start py-3"
					: "grid min-h-svh place-items-center bg-slate-50 p-6"
			}
			role="status"
			aria-busy="true"
		>
			<div
				className={`grid gap-3 text-sm text-muted-foreground motion-safe:animate-[loading-enter_180ms_ease-out_100ms_both] ${inline ? "justify-items-start" : "justify-items-center text-center"}`}
			>
				{!inline && <BrandLogo className="h-auto w-40" />}
				<p>{message}</p>
				<div
					className="h-1 w-36 overflow-hidden rounded-full bg-slate-200"
					aria-hidden="true"
				>
					<span className="block h-full w-[45%] rounded-full bg-amber-700 motion-safe:animate-[loading-slide_1.15s_ease-in-out_infinite_alternate]" />
				</div>
			</div>
		</div>
	);
}
