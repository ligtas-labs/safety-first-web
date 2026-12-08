import { apiCommand } from "@/lib/api-command";
import { api } from "@/lib/auth-client";
import type { ClassRow } from "../types/classes-types";

export function getClasses() {
	return api<ClassRow[]>("classes");
}

export function getArchivedClasses() {
	return api<ClassRow[]>("classes?archived=true");
}

const classQueries = ["classes", "archivedClasses", "courses", "courseCatalog"];

export const createClass = (body: unknown) =>
	apiCommand("classes", classQueries, "POST", body);
export const joinClass = (body: unknown) =>
	apiCommand("classes/join", classQueries, "POST", body);
export const updateClass = (id: string, body: unknown) =>
	apiCommand(`classes/${id}`, classQueries, "PATCH", body);
export const archiveClass = (id: string) =>
	apiCommand(`classes/${id}/archive`, classQueries);
export const republishClass = (id: string, body: unknown) =>
	apiCommand(`classes/${id}/republish`, classQueries, "POST", body);
export const issueJoinCode = (id: string, replace = false) =>
	apiCommand(`classes/${id}/join-code${replace ? "?replace=true" : ""}`, [
		"classes",
	]);
