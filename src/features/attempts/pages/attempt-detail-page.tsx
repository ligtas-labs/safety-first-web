import { AssessmentFeedback } from "../components/assessment-feedback";
import { AttemptError } from "../components/attempt-error";
import { AttemptLink } from "../components/attempt-link";
import { AttemptLoading } from "../components/attempt-loading";
import { AttemptSummaryCard } from "../components/attempt-summary";
import { useAttemptDetail } from "../hooks/use-attempts";
import { progressSearch } from "../hooks/use-progress-page";
import type { AttemptPage } from "../types/attempts";
export function AttemptDetailPage({
	accountId,
	attemptId,
	page,
}: {
	page: AttemptPage;
	accountId: string;
	attemptId: string;
}) {
	const query = useAttemptDetail(accountId, attemptId);
	if (query.error)
		return (
			<AttemptError error={query.error} retry={() => void query.refetch()} />
		);
	const a = query.data;
	if (!a) return <AttemptLoading detail />;
	return (
		<section className="grid min-w-0 grid-cols-1 wrap-anywhere gap-5">
			<h2 className="font-semibold text-xl">Confirmed practice</h2>
			<AttemptSummaryCard attempt={a} />
			{a.retryOfId && a.retryOfId !== a.attemptId && (
				<AttemptLink
					href={`/progress/attempts/${a.retryOfId}${progressSearch(page)}`}
				>
					Original attempt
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
