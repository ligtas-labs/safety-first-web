import type { Assessment } from "../types/attempts";

function label(value: string) {
	return value.replaceAll("_", " ").replace(/^./, (s) => s.toUpperCase());
}
export function AssessmentFeedback({
	assessment: a,
}: {
	assessment: Assessment;
}) {
	const unmet = a.unmet_conditions;
	return (
		<>
			<h2 className="font-semibold text-lg">Area ratings</h2>
			<dl className="divide-y">
				{Object.entries(a.area_ratings).map(([area, rating]) => (
					<div key={area} className="flex justify-between gap-3 py-2">
						<dt>{label(area)}</dt>
						<dd>{rating} / 4</dd>
					</div>
				))}
			</dl>
			{(unmet.overall_below_three || unmet.areas.length > 0) && (
				<div>
					<h2 className="font-semibold">Unmet conditions</h2>
					{unmet.overall_below_three && <p>Overall rating below 3.</p>}
					{unmet.areas.length > 0 && (
						<p>Below 2 points: {unmet.areas.map(label).join(", ")}</p>
					)}
				</div>
			)}
			{Array.from(new Set(a.items.map((item) => item.stage))).map((stage) => (
				<section key={stage}>
					<h2 className="font-semibold text-lg">{label(stage)} feedback</h2>
					<ul className="divide-y">
						{a.items
							.filter((item) => item.stage === stage)
							.map((item, index) => (
								<li
									key={item.id ?? [item.area, item.label, index].join("-")}
									className="grid gap-1 py-3"
								>
									<strong>
										{label(item.area)} · {item.label}
									</strong>
									<span className="text-muted-foreground text-sm">
										{item.earned === null
											? "Not applicable"
											: `${item.earned} / ${item.possible}`}
									</span>
									{item.essential &&
										item.earned !== null &&
										item.earned < item.possible && (
											<p className="font-semibold">
												Essential requirement missed
											</p>
										)}
									{item.feedback && <p>{item.feedback}</p>}
								</li>
							))}
					</ul>
				</section>
			))}
		</>
	);
}
