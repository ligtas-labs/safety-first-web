import { render } from "@testing-library/react";
import type { ReactElement } from "react";
import { Notifications } from "@/components/shared/notifications";
import { AuthProvider } from "@/contexts/auth-context";

export function renderAuth(element: ReactElement) {
	return render(
		<Notifications>
			<AuthProvider>{element}</AuthProvider>
		</Notifications>,
	);
}
