import type { ReactNode } from "react";
import { navigate } from "@/lib/client-navigation";
export function AttemptLink({
	href,
	children,
}: {
	href: string;
	children: ReactNode;
}) {
	return (
		<a
			className="underline underline-offset-4 focus-visible:ring-2"
			href={href}
			onClick={(event) => {
				if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
					return;
				event.preventDefault();
				navigate(href);
			}}
		>
			{children}
		</a>
	);
}
