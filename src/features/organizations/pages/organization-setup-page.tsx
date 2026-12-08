import type { UseQueryResult } from "@tanstack/react-query";
import type { FormEvent } from "react";
import { Button, Input } from "@/components/ui";
import { provisionStudent } from "@/features/account";
import type { ApiCommand, SaveChange } from "@/lib/api-command";
import { clearFieldError } from "@/lib/forms/form-validation";
import { acceptInvitation, createOrganization } from "../api/organizations-api";
import { OrganizationFields } from "../forms/organization-fields";
import type { Org } from "../types/organizations-types";

export function OrganizationSetupPage({
	teacher,
	invite,
	busy,
	change,
	submitDetails,
	name,
	organizations,
}: {
	teacher: boolean;
	invite: string | null;
	busy: boolean;
	change: SaveChange;
	submitDetails: (
		event: FormEvent<HTMLFormElement>,
		command: (body: unknown) => ApiCommand,
		done?: string,
	) => void;
	name: string;
	organizations: UseQueryResult<Org[]>;
}) {
	return (
		<section>
			{teacher ? (
				<>
					{invite && (
						<Button
							disabled={busy}
							type="button"
							onClick={() => change(acceptInvitation(invite))}
						>
							Accept teacher invitation
						</Button>
					)}
					<form
						noValidate
						onInput={clearFieldError}
						onSubmit={(e) => submitDetails(e, createOrganization)}
					>
						<OrganizationFields />
						<div>
							<label htmlFor="organization-prefix">
								Join-code prefix (optional)
							</label>
							<Input
								id="organization-prefix"
								name="joinCodePrefix"
								maxLength={3}
								minLength={2}
								pattern="[A-Za-z]{2,3}"
								placeholder="CPU"
							/>
						</div>
						<Button disabled={busy} type="submit">
							Create organization
						</Button>
					</form>
				</>
			) : (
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
							maxLength={120}
							defaultValue={name}
						/>
					</div>
					<label>
						Organization
						<select name="organizationId" defaultValue="" required>
							<option value="" disabled>
								Select an organization
							</option>
							{organizations.data?.map((o) => (
								<option key={o.id} value={o.id}>
									{o.name} — {o.description}
								</option>
							))}
						</select>
					</label>
					<Button disabled={busy || !organizations.data?.length} type="submit">
						Join organization
					</Button>
				</form>
			)}
		</section>
	);
}
