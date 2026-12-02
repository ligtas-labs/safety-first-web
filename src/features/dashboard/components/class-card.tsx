import { Badge, Button } from "@/components/ui";
import { navigate } from "@/lib/client-navigation";
import type { ClassRow } from "./dashboard";

export function ClassCard({
	classroom,
	detail,
	code,
	teacher,
	busy,
	generate,
	approve,
}: {
	classroom: ClassRow;
	detail?: boolean;
	code?: string;
	teacher: boolean;
	busy: boolean;
	generate: () => void;
	approve: (id: string) => void;
}) {
	return (
		<article className="workspace-row">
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
			<p>
				{classroom.term}{" "}
				{classroom.status && (
					<Badge variant="secondary">{classroom.status}</Badge>
				)}
			</p>
			{teacher && (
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
			{classroom.requests?.map((request) => (
				<div className="class-request" key={request.id}>
					<span>{request.displayName}</span>
					<Button
						type="button"
						disabled={busy}
						onClick={() => approve(request.id)}
					>
						Approve enrollment
					</Button>
				</div>
			))}
		</article>
	);
}
