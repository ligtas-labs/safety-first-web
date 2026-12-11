import type { FormEventHandler } from "react";
import { Badge, Button, Input } from "@/components/ui";
import {
	Card,
	CardContent,
	CardFooter,
	CardHeader,
} from "@/components/ui/card";
import { fieldLength } from "@/lib/forms/field-lengths";
import { AccountAvatar } from "../components/account-avatar";

export function AccountSettingsPage({
	name,
	email,
	role,
	organization,
	profileDescription = "Choose the name others see in your classes.",
	busy,
	onInput,
	onSave,
}: {
	name: string;
	email?: string;
	role: string;
	organization?: string;
	profileDescription?: string;
	busy: boolean;
	onInput: FormEventHandler<HTMLFormElement>;
	onSave: FormEventHandler<HTMLFormElement>;
}) {
	return (
		<div className="account-settings-grid">
			<Card
				className="rounded-lg"
				role="region"
				aria-labelledby="account-profile-heading"
			>
				<CardHeader>
					<h2 id="account-profile-heading">Profile</h2>
					<p className="text-sm text-muted-foreground">{profileDescription}</p>
				</CardHeader>
				<form
					className="account-profile-form"
					noValidate
					onInput={onInput}
					onSubmit={onSave}
				>
					<CardContent>
						<label htmlFor="account-display-name">Display name</label>
						<Input
							id="account-display-name"
							name="displayName"
							defaultValue={name}
							maxLength={fieldLength.displayName}
							required
						/>
					</CardContent>
					<CardFooter>
						<Button disabled={busy} type="submit">
							Save profile
						</Button>
					</CardFooter>
				</form>
			</Card>
			<Card
				className="rounded-lg"
				role="region"
				aria-labelledby="account-details-heading"
			>
				<CardHeader className="flex flex-row items-center gap-3">
					<AccountAvatar name={name} size="small" />
					<h2 id="account-details-heading">Account Details</h2>
				</CardHeader>
				<CardContent>
					<dl className="account-details-list">
						{email && (
							<div>
								<dt>Sign-in email</dt>
								<dd>{email}</dd>
							</div>
						)}
						<div>
							<dt>Role</dt>
							<dd>
								<Badge variant="secondary">{role}</Badge>
							</dd>
						</div>
						{organization && (
							<div>
								<dt>Organization</dt>
								<dd>{organization}</dd>
							</div>
						)}
					</dl>
				</CardContent>
			</Card>
		</div>
	);
}
