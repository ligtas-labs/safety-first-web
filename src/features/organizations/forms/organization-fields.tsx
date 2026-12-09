import { Input } from "@/components/ui";
import { CharacterLimit } from "@/components/ui/character-limit";

export function OrganizationFields({
	organization,
}: {
	organization?: { name: string; description: string };
}) {
	return (
		<>
			<div>
				<label htmlFor="dashboard-field-1">Organization name</label>
				<Input
					id="dashboard-field-1"
					required
					name="name"
					maxLength={160}
					defaultValue={organization?.name}
				/>
			</div>
			<div>
				<label htmlFor="dashboard-field-2">Description</label>
				<CharacterLimit
					maxLength={2000}
					defaultValue={organization?.description}
				>
					{(describedBy) => (
						<textarea
							id="dashboard-field-2"
							aria-describedby={describedBy}
							required
							name="description"
							maxLength={2000}
							defaultValue={organization?.description}
						/>
					)}
				</CharacterLimit>
			</div>
		</>
	);
}
