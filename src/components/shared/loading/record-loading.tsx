export type RecordLoadingLayout =
	| "organization-records"
	| "member-records"
	| "course-records"
	| "inbox"
	| "invitation-inbox"
	| "activity";

const columns = {
	"organization-records":
		"minmax(0,25fr) minmax(0,13fr) minmax(0,21fr) minmax(0,16fr) minmax(0,18fr) 3rem",
	"member-records":
		"3.25rem minmax(0,37fr) minmax(0,23fr) minmax(0,14fr) minmax(0,19fr) 3rem",
	"course-records": "minmax(0,1fr) 10rem 10.5rem 3.75rem",
};

const rows = [0, 1, 2, 3];
const card = "rounded-md border border-border bg-card";

function Block({ size }: { size: string }) {
	return <span className={`loading-skeleton ${size}`} />;
}

function Pager() {
	return (
		<div className="flex flex-wrap items-center justify-between gap-3 border-t border-border p-3">
			<Block size="h-9 w-24" />
			<Block size="h-3 w-16" />
			<div className="flex gap-2">
				<Block size="size-9" />
				<Block size="size-9" />
			</div>
		</div>
	);
}

export function RecordLoading({ layout }: { layout: RecordLoadingLayout }) {
	if (layout === "activity") {
		return (
			<div className="grid gap-3 sm:grid-cols-3">
				{rows.slice(0, 3).map((row) => (
					<div key={row} className={`${card} grid gap-3 p-4`}>
						<Block size="size-4" />
						<Block size="h-6 w-9" />
						<Block size="h-3 w-4/5" />
						{row !== 1 && <Block size="h-3 w-28" />}
					</div>
				))}
			</div>
		);
	}

	if (layout === "inbox" || layout === "invitation-inbox") {
		return (
			<>
				<div
					className={`${card} grid md:grid-cols-[minmax(15rem,0.85fr)_minmax(0,1.4fr)]`}
				>
					<div className="divide-y divide-border border-b border-border md:border-r md:border-b-0">
						{rows.map((row) => (
							<div
								key={row}
								className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-2 px-4 py-3"
							>
								<Block size="h-3 w-3/4" />
								<Block size="h-5 w-14" />
								<Block size="h-3 w-3/5" />
								<Block size="col-start-1 h-3 w-1/3" />
							</div>
						))}
					</div>
					<div className="grid content-start gap-4 p-5">
						<div className="flex items-center gap-3">
							<Block size="size-11 shrink-0 rounded-full" />
							<div className="grid flex-1 gap-2">
								<Block size="h-4 w-3/4" />
								<Block size="h-5 w-28" />
							</div>
						</div>
						<div className="grid gap-3 sm:grid-cols-2">
							{rows.map((row) => (
								<div key={row} className="grid gap-2">
									<Block size="h-3 w-20" />
									<Block size="h-3 w-28" />
								</div>
							))}
						</div>
						<Block size="h-9 w-28" />
					</div>
				</div>
				{layout === "invitation-inbox" && <Pager />}
			</>
		);
	}

	const groups = {
		"organization-records": [
			"title",
			"status",
			"identity",
			"seats",
			"date",
			"action",
		],
		"member-records": ["check", "identity", "role", "status", "date", "action"],
		"course-records": ["title", "date", "count", "action"],
	}[layout];
	return (
		<div className={card}>
			{layout === "member-records" && (
				<div className="flex h-11 items-center gap-3 px-4">
					<Block size="size-4" />
					<Block size="h-3 w-16" />
				</div>
			)}
			<div className="hidden overflow-hidden lg:block">
				<div
					className="grid h-14 items-center gap-3 bg-muted px-4"
					style={{ gridTemplateColumns: columns[layout] }}
				>
					{groups.map((group) => (
						<div key={group}>
							{group !== "action" && group !== "check" && (
								<Block size="h-3 w-4/5 max-w-28" />
							)}
						</div>
					))}
				</div>
				{rows.map((row) => (
					<div
						key={row}
						className="grid min-h-14 items-center gap-3 border-b border-border px-4"
						style={{ gridTemplateColumns: columns[layout] }}
					>
						{groups.map((group) => (
							<div className="min-w-0" key={group}>
								{group === "identity" ? (
									<div className="flex items-center gap-2">
										<Block size="size-9 shrink-0 rounded-full" />
										<div className="grid flex-1 gap-2">
											<Block size="h-3 w-4/5" />
											{layout === "member-records" && (
												<Block size="h-3 w-3/5" />
											)}
										</div>
									</div>
								) : group === "seats" ? (
									<div className="grid gap-2">
										<Block size="h-3 w-16" />
										<Block size="h-3 w-14" />
									</div>
								) : (
									<Block
										size={
											group === "action"
												? "ml-auto size-8"
												: group === "check"
													? "size-4"
													: group === "status" || group === "role"
														? "h-5 w-12 max-w-full"
														: group === "count"
															? "mx-auto h-3 w-6"
															: "h-3 w-3/4"
										}
									/>
								)}
							</div>
						))}
					</div>
				))}
			</div>
			<div className="grid gap-3 p-3 lg:hidden">
				{rows.slice(0, 3).map((row) => (
					<div key={row} className={`${card} grid gap-3 p-4`}>
						<div className="flex items-center gap-2">
							{layout === "member-records" && (
								<>
									<Block size="size-4 shrink-0" />
									<Block size="size-9 shrink-0 rounded-full" />
								</>
							)}
							<div className="grid flex-1 gap-2">
								<Block size="h-4 w-4/5" />
								{layout === "member-records" && <Block size="h-3 w-3/5" />}
							</div>
							{layout !== "course-records" && (
								<Block size="h-5 w-12 shrink-0" />
							)}
							<Block size="size-8 shrink-0" />
						</div>
						{layout === "organization-records" && (
							<>
								<Block size="h-3 w-28" />
								<div className="flex items-center gap-2">
									<Block size="size-9 rounded-full" />
									<Block size="h-3 w-32" />
								</div>
								<Block size="h-3 w-20" />
								<Block size="h-3 w-16" />
								<Block size="h-3 w-16" />
							</>
						)}
						{layout === "member-records" && <Block size="h-5 w-14" />}
						<div className="flex gap-2">
							{layout === "course-records" && <Block size="h-5 w-16" />}
							<Block size="h-3 w-28 self-center" />
						</div>
					</div>
				))}
			</div>
			<Pager />
		</div>
	);
}
