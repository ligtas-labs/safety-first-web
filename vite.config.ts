import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
	plugins: [
		react(),
		tailwindcss(),
		{
			name: "class-invite-preview",
			apply: "build",
			enforce: "post",
			generateBundle(_, bundle) {
				const entry = bundle["index.html"];
				if (
					entry?.type !== "asset" ||
					typeof entry.source !== "string" ||
					!entry.source.includes("</head>")
				)
					this.error("Missing dashboard HTML for class invitations");
				const origin = new URL(
					process.env.PUBLIC_WEB_ORIGIN ||
						"https://safety-first.michaelconstantino.dev",
				).origin;
				if (!origin.startsWith("https://"))
					this.error("PUBLIC_WEB_ORIGIN must use HTTPS");
				// Leave the original request URL intact so every class keeps its own code.
				const tags = `<meta name="robots" content="noindex">
    <meta name="referrer" content="no-referrer">
    <meta property="og:type" content="website">
    <meta property="og:site_name" content="Safety First">
    <meta property="og:title" content="You're invited to join a class">
    <meta property="og:description" content="Sign in to Safety First to request class access.">
    <meta property="og:image" content="${origin}/class-invite.jpg">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:image:alt" content="Safety First class invitation">
    <meta name="twitter:card" content="summary_large_image">`;
				this.emitFile({
					type: "asset",
					fileName: "class-invite.html",
					source: entry.source.replace("</head>", `${tags}\n  </head>`),
				});
			},
		},
	],
	resolve: { tsconfigPaths: true },
});
