import type { UseQueryResult } from "@tanstack/react-query";
import type { FormEvent } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { LoadingState } from "@/components/shared/loading";
import { Button, Input } from "@/components/ui";
import { provisionStudent } from "@/features/account";
import type { ApiCommand } from "@/lib/api-command";
import { fieldLength } from "@/lib/forms/field-lengths";
import { clearFieldError } from "@/lib/forms/form-validation";
import type { Org } from "../types/organizations-types";

export function OrganizationSetupPage({
	busy,
	submitDetails,
	name,
	organizations,
}: {
	busy: boolean;
	submitDetails: (
		event: FormEvent<HTMLFormElement>,
		command: (body: unknown) => ApiCommand,
		done?: string,
	) => void;
	name: string;
	organizations: UseQueryResult<Org[]>;
}) {
	if (organizations.isPending)
		return (
			<LoadingState layout="organization-form" message="Loading schools..." />
		);
	// The dashboard owns the error toast and retry action for this query.
	if (!organizations.data) return null;
	if (!organizations.data.length)
		return (
			<EmptyState
				title="No schools available."
				description="Contact your school to confirm when registration opens."
			/>
		);
	return (
		<section>
			<form
				noValidate
				onInput={clearFieldError}
				onSubmit={(e) => submitDetails(e, provisionStudent)}
			>
				<div>
					<label htmlFor="dashboard-field-2">Display name</label>
					<Input
						id="dashboard-field-2"
						name="displayName"
						required
						maxLength={fieldLength.displayName}
						defaultValue={name}
					/>
				</div>
				<label>
					Organization
					<select name="organizationId" defaultValue="" required>
						<option value="" disabled>
							Select an organization
						</option>
						{organizations.data.map((o) => (
							<option key={o.id} value={o.id}>
								{o.name} — {o.description}
							</option>
						))}
					</select>
				</label>
				<Button disabled={busy} type="submit">
					Join organization
				</Button>
			</form>
		</section>
	);
}
