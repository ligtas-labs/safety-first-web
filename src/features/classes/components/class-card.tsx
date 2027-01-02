import { ArrowRight, Copy, Link2, Share2 } from "lucide-react";
import { useEffect, useState } from "react";
import classBanner from "@/assets/auth-construction.webp";
import { ConfirmAction } from "@/components/shared/confirm-action";
import { notify } from "@/components/shared/notifications";
import { Badge, Button } from "@/components/ui";
import { navigate } from "@/lib/client-navigation";
import type { ClassRow } from "../types/classes-types";
import { formatClassDates } from "../utils/class-dates";
import { buildClassInviteLink } from "../utils/class-invite-link";

export function ClassCard({
	classroom,
	detail,
	preview = false,
	code,
	teacher,
	busy,
	generate,
	replaceCode,
}: {
	classroom: ClassRow;
	detail?: boolean;
	preview?: boolean;
	code?: string;
	teacher: boolean;
	busy?: boolean;
	generate?: () => void;
	replaceCode?: () => void;
}) {
	const [expiredDeadline, setExpiredDeadline] = useState<number>();
	const expiresAt = classroom.codeExpiresAt
		? Date.parse(classroom.codeExpiresAt)
		: Number.NaN;
	const showTeacherCode = teacher && !classroom.archived;
	const codeExpired = expiresAt === expiredDeadline || expiresAt <= Date.now();

	useEffect(() => {
		if (!showTeacherCode || !Number.isFinite(expiresAt)) return;

		let timer: number | undefined;
		function checkExpiry() {
			const remaining = expiresAt - Date.now();
			if (remaining <= 0) {
				setExpiredDeadline(expiresAt);
				return;
			}
			// Browsers cap a single timeout at a signed 32-bit delay.
			timer = window.setTimeout(
				checkExpiry,
				Math.min(remaining, 2_147_483_647),
			);
		}
		checkExpiry();
		return () => window.clearTimeout(timer);
	}, [expiresAt, showTeacherCode]);

	const joinCode =
		showTeacherCode && !codeExpired ? (code ?? classroom.joinCode) : undefined;

	async function sendInvite(share: boolean) {
		if (!joinCode) return;
		if (expiresAt <= Date.now()) {
			setExpiredDeadline(expiresAt);
			return;
		}
		try {
			const url = buildClassInviteLink(location.origin, joinCode);
			if (share) {
				await navigator.share({
					title: "Safety First class invitation",
					text: `Join my ${classroom.name} class on Safety First! Tap the link to request access.`,
					url,
				});
			} else {
				await navigator.clipboard.writeText(url);
				notify("Invite link copied.");
			}
		} catch (error) {
			if (share && error instanceof Error && error.name === "AbortError")
				return;
			notify(
				share
					? "Sharing failed. Try Copy invite link."
					: "Could not copy the link. Share the class code instead.",
				"error",
			);
		}
	}
	return (
		<article className={detail ? "workspace-row" : "workspace-row class-tile"}>
			{!detail && (
				<img className="class-tile-banner" src={classBanner} alt="" />
			)}
			<div className={detail ? undefined : "class-tile-body"}>
				{!detail && (
					<h3>
						<a
							title={classroom.name}
							href={`/classes/${encodeURIComponent(classroom.id)}`}
							onClick={(e) => {
								if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
								e.preventDefault();
								navigate(e.currentTarget.pathname);
							}}
						>
							{classroom.name}
						</a>
					</h3>
				)}
				{(classroom.courseCode || classroom.stubCode) && (
					<div className="flex flex-wrap gap-2">
						{classroom.courseCode && (
							<Badge
								variant="secondary"
								className="h-auto max-w-full flex-wrap justify-start rounded-md py-1 whitespace-normal"
							>
								<span>Course code</span>
								<span className="font-mono font-semibold [overflow-wrap:anywhere]">
									{classroom.courseCode}
								</span>
							</Badge>
						)}
						{classroom.stubCode && (
							<Badge
								variant="outline"
								className="h-auto max-w-full flex-wrap justify-start rounded-md py-1 whitespace-normal"
							>
								<span>Stub code</span>
								<span className="font-mono font-semibold [overflow-wrap:anywhere]">
									{classroom.stubCode}
								</span>
							</Badge>
						)}
					</div>
				)}
				<dl className="class-card-facts">
					{classroom.teacherName && (
						<div>
							<dt>Instructor</dt>
							<dd>{classroom.teacherName}</dd>
						</div>
					)}
					<div>
						<dt>{classroom.startsOn && classroom.endsOn ? "Dates" : "Term"}</dt>
						<dd>{formatClassDates(classroom)}</dd>
					</div>
					{preview && teacher && !classroom.archived && (
						<div>
							<dt>Join code</dt>
							<dd>
								{classroom.joinCode && !codeExpired ? (
									<code>{classroom.joinCode}</code>
								) : codeExpired ? (
									"Expired"
								) : (
									"Pending setup"
								)}
							</dd>
						</div>
					)}
				</dl>
				{classroom.archived && (
					<Badge variant="secondary">Archived · Read-only</Badge>
				)}
				{!classroom.archived && classroom.status && (
					<Badge variant="secondary">{classroom.status}</Badge>
				)}
				{teacher && !preview && !classroom.archived && (
					<div className="class-code-actions">
						{joinCode ? (
							<div className="flex flex-wrap items-center gap-2">
								Class code <code>{joinCode}</code>{" "}
								<Button
									variant="ghost"
									size="icon"
									aria-label="Copy join code"
									title="Copy join code"
									type="button"
									onClick={async () => {
										if (expiresAt <= Date.now()) {
											setExpiredDeadline(expiresAt);
											return;
										}
										try {
											await navigator.clipboard.writeText(joinCode);
											notify("Join code copied.");
										} catch {
											notify(
												"Copy failed. Select the join code to copy it.",
												"error",
											);
										}
									}}
								>
									<Copy size={16} aria-hidden="true" />
								</Button>
								<Button
									type="button"
									variant="outline"
									onClick={() => void sendInvite(false)}
								>
									<Link2 aria-hidden="true" size={16} />
									Copy invite link
								</Button>
								{typeof navigator.share === "function" && (
									<Button
										type="button"
										variant="outline"
										onClick={() => void sendInvite(true)}
									>
										<Share2 aria-hidden="true" size={16} />
										Share
									</Button>
								)}
							</div>
						) : (
							<p>
								{codeExpired
									? "The join code has expired."
									: "Set up a class code to share with students."}
							</p>
						)}
						{!joinCode && (
							<Button
								variant="outline"
								type="button"
								disabled={busy}
								onClick={generate}
							>
								{codeExpired ? "Renew join code" : "Set up class code"}
							</Button>
						)}
					</div>
				)}
				{joinCode && detail && replaceCode && (
					<ConfirmAction
						label="Replace join code"
						description="The current code will stop working."
						disabled={busy}
						onConfirm={replaceCode}
					/>
				)}
				{!detail && (
					<footer className="class-tile-footer">
						<a
							href={`/classes/${encodeURIComponent(classroom.id)}`}
							onClick={(event) => {
								if (
									event.metaKey ||
									event.ctrlKey ||
									event.shiftKey ||
									event.altKey
								)
									return;
								event.preventDefault();
								navigate(event.currentTarget.pathname);
							}}
						>
							{classroom.archived ? "View class details" : "Go to class"}{" "}
							<ArrowRight size={16} aria-hidden="true" />
						</a>
					</footer>
				)}
			</div>
		</article>
	);
}
