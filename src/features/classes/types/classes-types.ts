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
