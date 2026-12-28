import { useErrorToast } from "@/components/shared/notifications";
import { AttemptLink } from "../components/attempt-link";
import { AttemptLoading } from "../components/attempt-loading";
import { useProgressPage } from "../hooks/use-progress-page";
import { attemptIdSchema } from "../types/attempts";
import { AttemptDetailPage } from "./attempt-detail-page";
import { AttemptHistoryPage } from "./attempt-history-page";

function InvalidLink() {
	const message =
		"This progress link is invalid. Open My Progress to start again.";
	useErrorToast(message);
	return (
		<div className="load-error">
			<p role="alert">{message}</p>
			<AttemptLink href="/progress">Return to My Progress</AttemptLink>
		</div>
	);
}

export function AttemptProgress({
	accountId,
	attemptId,
}: {
	accountId: string;
	attemptId: string | null;
}) {
	const page = useProgressPage();
	if (page === null) return <AttemptLoading detail={attemptId !== null} />;
	if (!page.success) return <InvalidLink />;
	if (attemptId === null)
		return <AttemptHistoryPage accountId={accountId} page={page.data} />;
	const id = attemptIdSchema.safeParse(attemptId);
	return id.success ? (
		<AttemptDetailPage
			accountId={accountId}
			page={page.data}
			attemptId={id.data}
		/>
	) : (
		<InvalidLink />
	);
}
