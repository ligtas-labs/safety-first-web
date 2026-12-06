import type { UseQueryResult } from "@tanstack/react-query";
import type { FormEvent } from "react";
import { LoadingState } from "@/components/shared/loading";
import { Button, Input } from "@/components/ui";
import { navigate } from "@/lib/client-navigation";
import { clearFieldError } from "@/lib/forms/form-validation";
import { OrganizationDirectory } from "../components/organization-directory";
import { OrganizationFields } from "../forms/organization-fields";
import type { Directory } from "../types/organizations-types";
export function OrganizationSettingsPage({
	busy,
	directory,
	isManager,
	submitDetails,
}: {
	busy: boolean;
	directory: UseQueryResult<Directory>;
	isManager: boolean;
	submitDetails: (
		event: FormEvent<HTMLFormElement>,
		endpoint: string,
		method?: string,
		done?: string,
	) => void;
}) {
	return (
		<>
			<Button
				type="button"
				variant="ghost"
				onClick={() => navigate("/dashboard")}
			>
				Back to dashboard
			</Button>
			{isManager ? (
				<>
					{directory.isPending && (
						<LoadingState layout="form" message="Loading organization…" />
					)}
					{directory.data && (
						<section>
							<form
								noValidate
								onInput={clearFieldError}
								onSubmit={(e) => submitDetails(e, "organization", "PATCH")}
							>
								<OrganizationFields
									organization={directory.data.organization}
								/>
								<Button disabled={busy} type="submit">
									Save organization
								</Button>
							</form>
							<form
								noValidate
								onInput={clearFieldError}
								onSubmit={(e) =>
									submitDetails(
										e,

										"organization/invitations",

										"POST",

										"Invitation sent.",
									)
								}
							>
								<label htmlFor="dashboard-field-7">
									Teacher email
									<Input
										id="dashboard-field-7"
										type="email"
										required
										name="email"
									/>
								</label>
								<Button disabled={busy} type="submit">
									Invite teacher
								</Button>
							</form>
							<OrganizationDirectory
								people={directory.data.people}
								classes={directory.data.classes}
							/>
						</section>
					)}
				</>
			) : (
				<section>
					<p>Only organization managers can access these settings.</p>
				</section>
			)}
		</>
	);
}
