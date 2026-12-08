import { auth } from "@/lib/auth-client";

export function authorizeMobile(
	consent: boolean,
	accept: boolean,
	query: string,
) {
	if (!auth) throw new Error("Missing auth configuration");
	return auth.$fetch<{ url: string }>(
		consent ? "/oauth2/consent" : "/oauth2/continue",
		{
			method: "POST",
			body: consent
				? { accept, oauth_query: query }
				: { selected: true, oauth_query: query },
		},
	);
}
