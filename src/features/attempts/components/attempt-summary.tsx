import { Badge, Card } from "@/components/ui";
import type { AttemptSummary } from "../types/attempts";
import { AttemptLink } from "./attempt-link";

const names = {
	initial: "Initial attempt",
	corrective_retry: "Corrective retry",
	independent_check: "Independent check",
};
export function AttemptSummaryCard({
	attempt: a,
	href,
}: {
	attempt: AttemptSummary;
	href?: string;
}) {
	const pass = a.passOrRetry === "pass";
	return (
		<Card className="min-w-0 gap-4 p-4 sm:p-5">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div>
					<h3 className="font-semibold text-lg">
						{href ? (
							<AttemptLink href={href}>
								{a.moduleTitle}
								<span className="sr-only">
									{" "}
									· {names[a.kind]} · {new Date(a.completedAt).toLocaleString()}
								</span>
							</AttemptLink>
						) : (
							a.moduleTitle
						)}
					</h3>
					<p className="text-muted-foreground text-sm">
						{a.scenarioVariantCode} · v{a.scenarioVersionNo}
					</p>
				</div>
				<div className="flex flex-wrap items-center gap-2">
					<Badge variant="outline">{names[a.kind]}</Badge>
					<Badge variant={pass ? "default" : "secondary"}>
						{pass ? "Pass" : "Retry"}
					</Badge>
					<strong className="tabular-nums">
						{a.overallRating.toFixed(2)} / 4.00
					</strong>
				</div>
			</div>
			<dl className="grid gap-3 text-sm sm:grid-cols-3">
				{Object.entries({
					Started: a.startedAt,
					Completed: a.completedAt,
					Synced: a.receivedAt,
				}).map(([label, time]) => (
					<div key={label}>
						<dt className="text-muted-foreground">{label}</dt>
						<dd>
							<time dateTime={time}>{new Date(time).toLocaleString()}</time>
						</dd>
					</div>
				))}
			</dl>
		</Card>
	);
}
