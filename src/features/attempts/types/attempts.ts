export type AttemptPage = { offset: number; limit: number };
export type AttemptSummary = {
	attemptId: string;
	clientAttemptId: string;
	moduleCode: string;
	moduleTitle: string;
	scenarioVariantCode: string;
	scenarioVersionNo: number;
	kind: "initial" | "corrective_retry" | "independent_check";
	retryOfId: string | null;
	startedAt: string;
	completedAt: string;
	receivedAt: string;
	overallRating: number;
	passOrRetry: "pass" | "retry";
};
type Stage = {
	identified: string[];
	order: string[];
	drafts: Record<string, Record<string, string | number | string[]>>;
};
export type Assessment = {
	area_ratings: Record<string, number>;
	area_percentages: Record<string, number>;
	area_counts: Record<string, number>;
	area_points: Record<string, number>;
	unmet_conditions: { overall_below_three: boolean; areas: string[] };
	overall_rating: number;
	passes: boolean;
	status: "confirmed";
	items: {
		stage: string;
		area: string;
		label: string;
		earned: number | null;
		possible: number;
		id?: string;
		hazard?: string;
		field?: string;
		feedback?: string;
		best_option_ids?: string[];
	}[];
};
export type AttemptDetail = AttemptSummary & {
	worksheets: { initial: Stage; reassessment: Stage };
	assessment: Assessment;
};
