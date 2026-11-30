import logo from "@/assets/safety-first-wordmark.png";

export function BrandLogo({ className }: { className?: string }) {
	return (
		<img
			className={`h-auto max-w-full rounded-lg bg-[#f0f6fc] px-2.5 py-1.5 ${className ?? ""}`}
			src={logo}
			alt="Safety First"
			width={2172}
			height={724}
		/>
	);
}
