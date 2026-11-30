import logo from "@/assets/safety-first-wordmark.png";

export function BrandLogo({ className }: { className?: string }) {
	return (
		<img
			className={className}
			src={logo}
			alt="Safety First"
			width={2172}
			height={724}
		/>
	);
}
