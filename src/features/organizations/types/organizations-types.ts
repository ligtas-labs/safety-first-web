export type Org = { id: string; name: string; description: string };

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

type Person = {
	id: string;
	displayName: string;
	role: string;
	isManager?: boolean;
	suspendedAt?: string | null;
};
