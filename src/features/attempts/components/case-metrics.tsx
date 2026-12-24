import type { CaseProgress } from "../types/attempts";

export function CaseMetrics({ progress }: { progress: CaseProgress[] }) {
	return (
		<>
			{progress.map((entry) => (
				<section
					className="grid min-w-0 gap-2 rounded-xl border p-4"
					key={entry.moduleCode}
				>
					<h3 className="font-semibold">{entry.moduleTitle}</h3>
					<p className="text-sm text-muted-foreground">
						Guided completions · {entry.guidedCount}
					</p>
					<dl className="grid gap-3 sm:grid-cols-3">
						{(["baseline", "latest", "best"] as const).map((key) => {
							const grade = entry[key];
							return (
								<div key={key}>
									<dt className="text-sm text-muted-foreground">
										{
											{ baseline: "Baseline", latest: "Latest", best: "Best" }[
												key
											]
										}
									</dt>
									<dd className="font-semibold tabular-nums">
										{grade
											? `${grade.overallRating.toFixed(2)} / 4 · ${grade.passOrRetry === "pass" ? "Passed" : "Failed"}`
											: "No result yet"}
									</dd>
								</div>
							);
						})}
					</dl>
				</section>
			))}
		</>
	);
}
