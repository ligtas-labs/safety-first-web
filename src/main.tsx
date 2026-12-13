import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import { Notifications } from "@/components/shared/notifications";
import App from "./App.tsx";

const rootElement = document.getElementById("root");
if (!rootElement) throw new Error("Root element is missing");

createRoot(rootElement).render(
	<StrictMode>
		<Notifications>
			<App />
		</Notifications>
	</StrictMode>,
);
