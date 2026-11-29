import logo from "@/assets/safety-first-logo.webp";

export function BrandLogo({ className }: { className?: string }) {
	return (
		<img
			className={className}
			src={logo}
			alt="Safety First"
			width={640}
			height={224}
		/>
	);
}
