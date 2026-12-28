import { z } from "zod";
import { pageSizes } from "@/components/shared/offset-page";

export const attemptIdSchema = z.guid();
const timestamp = z.iso.datetime({ offset: true });
const rating = z.number().min(1).max(4);
const count = z.int().nonnegative();
const offset = count.max(2147483647);
const limit = z.int().min(1).max(50);

export const progressPageSchema = z.object({
	offset: z.string().regex(/^\d+$/).transform(Number).pipe(offset).default(0),
	limit: z
		.string()
		.regex(/^\d+$/)
		.transform(Number)
		.pipe(z.literal(pageSizes))
		.default(10),
});

const summary = z.object({
	attemptId: attemptIdSchema,
	clientAttemptId: attemptIdSchema,
	moduleCode: z.string().min(1),
	moduleTitle: z.string().trim().min(1),
	scenarioVariantCode: z.string().min(1),
	scenarioVersionNo: z.int().positive(),
	kind: z.enum(["initial", "corrective_retry", "independent_check"]),
	retryOfId: attemptIdSchema.nullable(),
	startedAt: timestamp,
	completedAt: timestamp,
	receivedAt: timestamp,
	overallRating: rating,
	passOrRetry: z.enum(["pass", "retry"]),
});
const metric = summary
	.pick({ attemptId: true, overallRating: true, passOrRetry: true })
	.nullable();
const caseProgress = z.object({
	moduleCode: z.string().min(1),
	moduleTitle: z.string().trim().min(1),
	guidedCount: count,
	baseline: metric,
	latest: metric,
	best: metric,
});
export type CaseProgress = z.infer<typeof caseProgress>;
export const historySchema = z.object({
	progress: z.array(caseProgress).default([]),
	items: z.array(summary),
	total: count,
	offset,
	limit,
});
const stage = z.object({
	identified: z.array(z.string()),
	order: z.array(z.string()),
	drafts: z.record(
		z.string(),
		z.record(z.string(), z.union([z.string(), z.int(), z.array(z.string())])),
	),
});
const assessment = z.object({
	area_ratings: z.record(z.string(), z.int().min(1).max(4)),
	area_percentages: z.record(z.string(), z.number().min(0).max(100)),
	area_counts: z.record(z.string(), count),
	area_points: z.record(z.string(), z.number().nonnegative()),
	unmet_conditions: z.object({
		overall_below_three: z.boolean(),
		areas: z.array(z.string()),
	}),
	overall_rating: rating,
	passes: z.boolean(),
	status: z.literal("confirmed"),
	items: z.array(
		z.object({
			stage: z.string(),
			area: z.string(),
			label: z.string(),
			earned: count.nullable(),
			possible: z.int().positive(),
			essential: z.boolean().optional(),
			id: z.string().optional(),
			hazard: z.string().optional(),
			field: z.string().optional(),
			feedback: z.string().optional(),
			best_option_ids: z.array(z.string()).optional(),
		}),
	),
});
export const detailSchema = summary.extend({
	worksheets: z.object({ initial: stage, reassessment: stage }),
	assessment,
});
export type AttemptPage = Pick<
	z.infer<typeof historySchema>,
	"offset" | "limit"
>;
export type AttemptSummary = z.infer<typeof summary>;
export type Assessment = z.infer<typeof assessment>;
