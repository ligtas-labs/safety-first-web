import type { UseQueryResult } from "@tanstack/react-query";
import type { FormEvent } from "react";
import { LoadingState } from "@/components/shared/loading";
import { Button } from "@/components/ui";
import type { ApiCommand } from "@/lib/api-command";
import { clearFieldError } from "@/lib/forms/form-validation";
import { updateOrganization } from "../api/organizations-api";
import { OrganizationFields } from "../forms/organization-fields";
import type { Org } from "../types/organizations-types";
export function OrganizationSettingsPage({
	busy,
	organizationDetails,
	isManager,
	submitDetails,
}: {
	busy: boolean;
	organizationDetails: UseQueryResult<Org>;
	isManager: boolean;
	submitDetails: (
		event: FormEvent<HTMLFormElement>,
		command: (body: unknown) => ApiCommand,
		done?: string,
	) => void;
}) {
	return (
		<>
			{isManager ? (
				<>
					{organizationDetails.isPending && (
						<LoadingState
							layout="organization-form"
							message="Loading organization…"
						/>
					)}
					{organizationDetails.data && (
						<section>
							<form
								noValidate
								onInput={clearFieldError}
								onSubmit={(e) => submitDetails(e, updateOrganization)}
							>
								<OrganizationFields organization={organizationDetails.data} />
								<Button disabled={busy} type="submit">
									Save organization
								</Button>
							</form>
						</section>
					)}
				</>
			) : (
				<section>
					<p>Only organization moderators can access these settings.</p>
				</section>
			)}
		</>
	);
}
