import { Input } from "@/components/ui";
import { CharacterLimit } from "@/components/ui/character-limit";
import { fieldLength } from "@/lib/forms/field-lengths";

export function OrganizationFields({
	organization,
}: {
	organization?: { name: string; description: string };
}) {
	return (
		<>
			<div>
				<label htmlFor="dashboard-field-1">Organization Name</label>
				<Input
					id="dashboard-field-1"
					required
					name="name"
					maxLength={fieldLength.organizationName}
					defaultValue={organization?.name}
				/>
			</div>
			<div>
				<label htmlFor="dashboard-field-2">Description</label>
				<CharacterLimit
					maxLength={fieldLength.organizationDescription}
					defaultValue={organization?.description}
				>
					{(describedBy) => (
						<textarea
							id="dashboard-field-2"
							aria-describedby={describedBy}
							required
							name="description"
							maxLength={fieldLength.organizationDescription}
							defaultValue={organization?.description}
						/>
					)}
				</CharacterLimit>
			</div>
		</>
	);
}
