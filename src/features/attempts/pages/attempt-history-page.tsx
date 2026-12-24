import { EmptyState } from "@/components/shared/empty-state";
import { OffsetPagination } from "@/components/shared/offset-pagination";
import { Button } from "@/components/ui";
import { navigate } from "@/lib/client-navigation";
import { AttemptError } from "../components/attempt-error";
import { AttemptLoading } from "../components/attempt-loading";
import { AttemptSummaryCard } from "../components/attempt-summary";
import { CaseMetrics } from "../components/case-metrics";
import { useAttemptHistory } from "../hooks/use-attempts";
import { progressSearch } from "../hooks/use-progress-page";
import type { AttemptPage } from "../types/attempts";
export function AttemptHistoryPage({
	accountId,
	page,
}: {
	accountId: string;
	page: AttemptPage;
}) {
	const query = useAttemptHistory(accountId, page);
	if (query.error)
		return (
			<AttemptError error={query.error} retry={() => void query.refetch()} />
		);
	if (!query.data) return <AttemptLoading />;
	const { items, total } = query.data;
	function go(next: AttemptPage) {
		navigate(`/progress${progressSearch(next)}`);
	}
	return (
		<section className="grid min-w-0 grid-cols-1 wrap-anywhere gap-4">
			<h2 className="font-semibold text-xl">Attempt history</h2>
			<p>
				Only you can see this practice here. Syncing does not submit it to a
				class.
			</p>
			<CaseMetrics progress={query.data.progress} />
			{!total ? (
				<EmptyState
					title={
						query.data.progress.length
							? "No graded attempts yet"
							: "No synced attempts yet"
					}
					description="Complete and sync practice in the Android app to see it here."
				/>
			) : !items.length ? (
				<Button onClick={() => go({ ...page, offset: 0 })}>
					Return to first page
				</Button>
			) : (
				<>
					{items.map((a) => (
						<AttemptSummaryCard
							attempt={a}
							key={a.attemptId}
							href={`/progress/attempts/${a.attemptId}${progressSearch(page)}`}
						/>
					))}
					<OffsetPagination
						{...page}
						total={total}
						visible={items.length}
						pending={query.isFetching}
						onChange={go}
						label="Attempt history pagination"
					/>
				</>
			)}
		</section>
	);
}
