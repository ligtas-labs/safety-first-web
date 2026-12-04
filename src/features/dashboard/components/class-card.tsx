import { ArrowRight } from "lucide-react";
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
	approve,
}: {
	classroom: ClassRow;
	detail?: boolean;
	preview?: boolean;
	code?: string;
	teacher: boolean;
	busy?: boolean;
	generate?: () => void;
	approve?: (id: string) => void;
}) {
	return (
		<article className={detail ? "workspace-row" : "workspace-row class-tile"}>
			{!detail && (
				<img className="class-tile-banner" src={classBanner} alt="" />
			)}
			{!detail && (
				<h3>
					<a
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
				{preview && teacher && (
					<div>
						<dt>Join code</dt>
						<dd>
							{classroom.joinCode ? (
								<code>{classroom.joinCode}</code>
							) : (
								"Pending setup"
							)}
						</dd>
					</div>
				)}
			</dl>
			{classroom.status && (
				<Badge variant="secondary">{classroom.status}</Badge>
			)}
			{teacher && !preview && (
				<div className="class-code-actions">
					{code ? (
						<p>
							Class code <code>{code}</code>
						</p>
					) : (
						<p>Set up a class code to share with students.</p>
					)}
					{!code && (
						<Button
							variant="outline"
							type="button"
							disabled={busy}
							onClick={generate}
						>
							Set up class code
						</Button>
					)}
				</div>
			)}
			{!preview &&
				classroom.requests?.map((request) => (
					<div className="class-request" key={request.id}>
						<span>{request.displayName}</span>
						<Button
							type="button"
							disabled={busy}
							onClick={() => approve?.(request.id)}
						>
							Approve enrollment
						</Button>
					</div>
				))}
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
						Go to class <ArrowRight size={16} aria-hidden="true" />
					</a>
				</footer>
			)}
		</article>
	);
}
