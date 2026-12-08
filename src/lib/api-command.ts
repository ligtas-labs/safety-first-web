import { api } from "./auth-client";

export type CommandResult =
	| {
			joinCode?: string;
			status?: string;
	  }
	| undefined;

export function apiCommand(
	path: string,
	invalidates: readonly string[],
	method = "POST",
	body?: unknown,
) {
	return { run: () => api<CommandResult>(path, method, body), invalidates };
}

export type ApiCommand = ReturnType<typeof apiCommand> & {
	enrollmentDecision?: true;
};
export type SaveChange = (
	command: ApiCommand,
	done?: string,
	reportError?: (message: string, status?: number) => void,
) => Promise<true | undefined>;
