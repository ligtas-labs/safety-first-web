import { AssessmentFeedback } from "../components/assessment-feedback";
import { AttemptError } from "../components/attempt-error";
import { AttemptLink } from "../components/attempt-link";
import { AttemptSummaryCard } from "../components/attempt-summary";
import { useAttemptDetail } from "../hooks/use-attempts";
import { progressSearch, useProgressPage } from "../hooks/use-progress-page";
export function AttemptDetailPage({
	accountId,
	attemptId,
}: {
	accountId: string;
	attemptId: string;
}) {
	const page = useProgressPage();
	const query = useAttemptDetail(accountId, attemptId);
	if (query.error)
		return (
			<AttemptError error={query.error} retry={() => void query.refetch()} />
		);
	const a = query.data;
	if (!a) return <p role="status">Loading attempt…</p>;
	return (
		<section className="grid gap-5">
			<h2 className="font-semibold text-xl">Confirmed practice</h2>
			<AttemptSummaryCard attempt={a} />
			{a.retryOfId && a.retryOfId !== a.attemptId && (
				<AttemptLink
					href={`/progress/attempts/${a.retryOfId}${progressSearch(page)}`}
				>
					Previous attempt
				</AttemptLink>
			)}
			<AssessmentFeedback assessment={a.assessment} />
			<p className="text-muted-foreground text-sm">
				Practice feedback only. This score does not certify real-site
				competence.
			</p>
		</section>
	);
}
