// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { CaseMetrics } from "../components/case-metrics";
import { historySchema } from "../types/attempts";

test("uses account-wide results even when no graded rows are on this page", () => {
	const grade = {
		attemptId: "33333333-3333-4333-8333-333333333333",
		overallRating: 3.57,
		passOrRetry: "retry",
	};
	const page = historySchema.parse({
		items: [],
		total: 2,
		offset: 2,
		limit: 1,
		progress: [
			{
				moduleCode: "work_at_height",
				moduleTitle: "Work at Height",
				guidedCount: 1,
				baseline: grade,
				latest: grade,
				best: { ...grade, overallRating: 3.29, passOrRetry: "pass" },
			},
		],
	});
	render(<CaseMetrics progress={page.progress} />);
	expect(screen.getByText("Best")).toBeTruthy();
	expect(screen.getByText("3.29 / 4 · Passed")).toBeTruthy();
	expect(screen.getAllByText("3.57 / 4 · Failed")).toHaveLength(2);
});
