export type Course = { id: string; title: string; code?: string | null };

export type Org = { id: string; name: string; description: string };

export type Account = {
	status: string;

	id?: string;

	role?: "student" | "teacher";

	displayName?: string;

	email?: string;

	organization?: { name: string; isManager: boolean };
};

type Person = { id: string; displayName: string; role: string };

export type ClassRow = {
	archived?: boolean;

	courseId?: string;

	courseCode?: string;

	stubCode?: string;

	joinCode?: string | null;

	codeExpiresAt?: string | null;

	teacherName?: string;

	id: string;

	name: string;

	term: string;

	startsOn?: string;

	endsOn?: string;

	status?: string;

	requests?: { id: string; displayName: string }[];

	roster?: { id: string; displayName: string }[];
};

export type Directory = {
	organization: { name: string; description: string };

	people: Person[];

	classes: {
		id: string;

		name: string;

		teacherName: string;

		roster: Person[];
	}[];
};

export type SaveDashboardChange = (
	path: string,
	body: unknown,
	method?: string,
	done?: string,
	reportError?: (message: string, status?: number) => void,
) => Promise<true | undefined>;
