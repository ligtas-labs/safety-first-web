import { Input } from "@/components/ui";
import type { ClassRow } from "../types/classes-types";

export function classDateRange(
	startsOn: FormDataEntryValue,

	endsOn: FormDataEntryValue,
) {
	// Keep the term label for API versions that predate structured dates.

	return { startsOn, endsOn, term: `${startsOn} to ${endsOn}` };
}

export function ClassDateFields({
	prefix,

	classroom,
}: {
	prefix: string;

	classroom?: ClassRow;
}) {
	return (
		<div className="class-schedule-fields">
			<div>
				<label htmlFor={`${prefix}-start`}>
					Start date
					<Input
						id={`${prefix}-start`}
						name="startsOn"
						type="date"
						defaultValue={classroom?.startsOn}
						required={!classroom || Boolean(classroom.startsOn)}
					/>
				</label>
			</div>
			<div>
				<label htmlFor={`${prefix}-end`}>
					End date
					<Input
						id={`${prefix}-end`}
						name="endsOn"
						type="date"
						defaultValue={classroom?.endsOn}
						required={!classroom || Boolean(classroom.endsOn)}
					/>
				</label>
			</div>
		</div>
	);
}
