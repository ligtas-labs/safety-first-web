import { ArrowRight } from "lucide-react";
import { useState } from "react";
import classBanner from "@/assets/auth-construction.webp";
import { Badge, Button } from "@/components/ui";
import { navigate } from "@/lib/client-navigation";
import { formatClassDates } from "./class-dates";
import type { ClassRow } from "./dashboard";

export function ClassCard({
	classroom,
	detail,
	preview = false,
	code,
	teacher,
	busy,
	generate,
	replaceCode,
	decide,
}: {
	classroom: ClassRow;
	detail?: boolean;
	preview?: boolean;
	code?: string;
	teacher: boolean;
	busy?: boolean;
	generate?: () => void;
	replaceCode?: () => void;
	decide?: (id: string, action: "approve" | "deny" | "revoke") => void;
}) {
	const [copyMessage, setCopyMessage] = useState("");
	const codeExpired = Boolean(
		classroom.codeExpiresAt &&
			Date.parse(classroom.codeExpiresAt) <= Date.now(),
	);
	const joinCode =
		teacher && !classroom.archived && !codeExpired
			? (code ?? classroom.joinCode)
			: undefined;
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
					<p>
						{[
							classroom.courseCode,
							classroom.stubCode && `Stub ${classroom.stubCode}`,
						]
							.filter(Boolean)
							.join(" · ")}
					</p>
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
							<p>
								Class code <code>{joinCode}</code>
							</p>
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
				{joinCode && (
					<div className="class-code-actions">
						<Button
							variant="outline"
							type="button"
							onClick={async () => {
								try {
									await navigator.clipboard.writeText(joinCode);
									setCopyMessage("Join code copied.");
								} catch {
									setCopyMessage(
										"Copy failed. Select the join code to copy it.",
									);
								}
							}}
						>
							Copy join code
						</Button>
						{detail && (
							<Button
								variant="ghost"
								type="button"
								disabled={busy}
								onClick={replaceCode}
							>
								Replace join code
							</Button>
						)}
						{copyMessage && <span role="status">{copyMessage}</span>}
					</div>
				)}
				{detail && teacher && (
					<div className="space-y-5 pt-4">
						{!classroom.archived && (
							<section>
								<h3 className="font-semibold">Pending requests</h3>
								{classroom.requests?.length ? (
									<ul>
										{classroom.requests.map((request) => (
											<li
												className="flex flex-wrap items-center gap-2 border-b py-2"
												key={request.id}
											>
												<span className="min-w-0 flex-1 break-words">
													{request.displayName}
												</span>
												<Button
													size="sm"
													disabled={busy}
													onClick={() => decide?.(request.id, "approve")}
													aria-label={`Approve enrollment for ${request.displayName}`}
												>
													Approve
												</Button>
												<Button
													size="sm"
													variant="outline"
													disabled={busy}
													onClick={() => decide?.(request.id, "deny")}
													aria-label={`Deny enrollment for ${request.displayName}`}
												>
													Deny
												</Button>
											</li>
										))}
									</ul>
								) : (
									<p>No pending requests.</p>
								)}
							</section>
						)}
						<section>
							<h3 className="font-semibold">Enrolled students</h3>
							{classroom.roster?.length ? (
								<ul>
									{classroom.roster.map((student) => (
										<li
											className="flex flex-wrap items-center gap-2 border-b py-2"
											key={student.id}
										>
											<span className="min-w-0 flex-1 break-words">
												{student.displayName}
											</span>
											{!classroom.archived && (
												<Button
													size="sm"
													variant="outline"
													disabled={busy}
													aria-label={`Revoke enrollment for ${student.displayName}`}
													onClick={() => {
														if (
															window.confirm(
																"Revoke access for " +
																	student.displayName +
																	"?",
															)
														)
															decide?.(student.id, "revoke");
													}}
												>
													Revoke access
												</Button>
											)}
										</li>
									))}
								</ul>
							) : (
								<p>No enrolled students.</p>
							)}
						</section>
					</div>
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
