import { apiCommand } from "@/lib/api-command";
import { api } from "@/lib/auth-client";
import type { Account } from "../types/account-types";

export function getAccount() {
	return api<Account>("account");
}

export const updateAccount = (body: unknown) =>
	apiCommand("account", ["account"], "PATCH", body);
export const provisionStudent = (body: unknown) =>
	apiCommand("account/student", ["account", "organizations"], "POST", body);
