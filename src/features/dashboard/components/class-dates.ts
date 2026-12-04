const dateFormat = new Intl.DateTimeFormat("en-PH", {
	month: "short",
	day: "numeric",
	year: "numeric",
	timeZone: "UTC",
});

export function formatClassDates({
	startsOn,
	endsOn,
	term,
}: {
	startsOn?: string;
	endsOn?: string;
	term: string;
}) {
	const legacy = /^(\d{4}-\d{2}-\d{2}) to (\d{4}-\d{2}-\d{2})$/.exec(term);
	const start = startsOn ?? legacy?.[1];
	const end = endsOn ?? legacy?.[2];
	if (!start || !end) return term;
	const startDate = new Date(start);
	const endDate = new Date(end);
	return Number.isNaN(startDate.valueOf()) ||
		Number.isNaN(endDate.valueOf()) ||
		endDate < startDate
		? term
		: dateFormat.formatRange(startDate, endDate);
}
