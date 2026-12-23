function SummarySkeleton() {
	return (
		<div className="grid min-w-0 gap-4 rounded-md border border-border bg-card p-4 sm:p-5">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div className="grid w-40 max-w-full gap-2">
					<span className="loading-skeleton h-5 w-4/5" />
					<span className="loading-skeleton h-3 w-3/5" />
				</div>
				<div className="flex w-56 max-w-full gap-2">
					<span className="loading-skeleton h-5 flex-1" />
					<span className="loading-skeleton h-5 w-12" />
					<span className="loading-skeleton h-5 w-16" />
				</div>
			</div>
			<div className="grid gap-3 sm:grid-cols-3">
				{["start", "end", "sync"].map((key) => (
					<div key={key} className="grid gap-2">
						<span className="loading-skeleton h-3 w-16" />
						<span className="loading-skeleton h-4 w-40 max-w-full" />
					</div>
				))}
			</div>
		</div>
	);
}
export function AttemptLoading({ detail = false }: { detail?: boolean }) {
	return (
		<div role="status" aria-busy="true">
			<span className="sr-only">
				{detail ? "Loading attempt…" : "Loading attempts…"}
			</span>
			<div aria-hidden="true" className="grid min-w-0 gap-4">
				<span className="loading-skeleton h-6 w-48 max-w-full" />
				{!detail && <span className="loading-skeleton h-4 w-4/5 max-w-xl" />}
				<SummarySkeleton />
				{detail ? (
					<>
						<span className="loading-skeleton h-5 w-32" />
						{["w-1/2", "w-2/5", "w-3/5", "w-1/3"].map((width) => (
							<div key={width} className="flex justify-between border-b py-2">
								<span className={`loading-skeleton h-4 ${width}`} />
								<span className="loading-skeleton h-4 w-10" />
							</div>
						))}
						<span className="loading-skeleton h-5 w-36" />
						<span className="loading-skeleton h-4 w-3/4" />
					</>
				) : (
					<>
						<SummarySkeleton />
						<SummarySkeleton />
					</>
				)}
			</div>
		</div>
	);
}
