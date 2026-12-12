import type { ReactNode } from "react";
import { BrandLogo } from "@/components/shared/branding";

import { RecordLoading, type RecordLoadingLayout } from "./record-loading";

const rows = [0, 1, 2, 3, 4, 5] as const;

function Skeleton({ className }: { className: string }) {
	return <span className={`loading-skeleton ${className}`} />;
}

function SkeletonLines({ count = 3 }: { count?: number }) {
	return (
		<div className="grid gap-3">
			{rows.slice(0, count).map((row) => (
				<Skeleton key={row} className={row % 2 ? "h-3 w-7/12" : "h-3 w-4/5"} />
			))}
		</div>
	);
}

export function LoadingState({
	message,
	layout = "page",
	count,
}: {
	message: string;
	layout?:
		| "brand"
		| "page"
		| "table"
		| "cards"
		| "list"
		| "detail"
		| "form"
		| "organization-form"
		| RecordLoadingLayout;
	count?: number;
}) {
	if (layout === "brand") {
		return (
			<div
				role="status"
				className="grid min-h-svh place-items-center bg-background p-6"
			>
				<div className="grid justify-items-center gap-4 text-center text-sm text-muted-foreground">
					<BrandLogo className="h-auto w-40" />
					<p>{message}</p>
					<div
						aria-hidden="true"
						className="h-1 w-36 overflow-hidden rounded-full bg-secondary"
					>
						<span className="brand-loading-bar block h-full w-2/5 rounded-full bg-primary" />
					</div>
				</div>
			</div>
		);
	}

	let placeholder: ReactNode;
	switch (layout) {
		case "organization-records":
		case "member-records":
		case "course-records":
		case "invitation-inbox":
		case "inbox":
		case "activity":
			placeholder = <RecordLoading layout={layout} />;
			break;
		case "table":
			placeholder = (
				<div className="overflow-hidden rounded-md border border-border bg-card">
					<div className="loading-table-row bg-sidebar">
						<Skeleton className="h-3 w-14" />
						<Skeleton className="h-3 w-3/4" />
						<Skeleton className="mx-auto h-3 w-4/5" />
						<Skeleton className="ml-auto h-3 w-2/3" />
					</div>
					{rows.slice(0, count ?? 6).map((row) => (
						<div
							className="loading-table-row border-t border-border even:bg-sidebar/30"
							key={row}
						>
							<Skeleton className={row % 2 ? "h-3 w-2/3" : "h-3 w-4/5"} />
							<Skeleton className="h-3 w-3/4" />
							<Skeleton className="mx-auto h-3 w-4" />
							<Skeleton className="ml-auto h-5 w-4/5" />
						</div>
					))}
					<div className="flex justify-between gap-4 border-t border-border p-3">
						<Skeleton className="h-8 w-28" />
						<Skeleton className="h-8 w-20" />
					</div>
				</div>
			);
			break;
		case "list":
			placeholder = (
				<div className="grid">
					{rows.slice(0, count ?? 4).map((row) => (
						<div
							key={row}
							className="grid h-14 content-center gap-2 border-t border-border px-2"
						>
							<Skeleton className={row % 2 ? "h-3 w-3/5" : "h-3 w-4/5"} />
							<Skeleton className="h-2 w-1/3" />
						</div>
					))}
				</div>
			);
			break;
		case "cards":
			placeholder = (
				<div className="loading-card-grid">
					{rows.slice(0, count ?? 2).map((row) => (
						<div
							key={row}
							className="overflow-hidden rounded-lg border border-border bg-card"
						>
							<Skeleton className="h-24 w-full rounded-none" />
							<div className="grid gap-4 p-4">
								<Skeleton className="h-5 w-3/4" />
								<SkeletonLines count={2} />
							</div>
						</div>
					))}
				</div>
			);
			break;
		case "detail":
			placeholder = (
				<div className="loading-detail-grid">
					<div className="grid gap-5 rounded-lg border border-border bg-card p-5">
						<Skeleton className="h-6 w-36" />
						<SkeletonLines count={4} />
					</div>
					<div className="grid gap-5 rounded-lg border border-border bg-card p-5">
						<Skeleton className="h-5 w-28" />
						<SkeletonLines count={3} />
					</div>
				</div>
			);
			break;
		case "organization-form":
			placeholder = (
				<div className="grid gap-4">
					<div className="grid gap-2">
						<Skeleton className="h-3 w-32" />
						<Skeleton className="h-11 w-full" />
					</div>
					<div className="grid gap-2">
						<Skeleton className="h-3 w-24" />
						<Skeleton className="h-24 w-full" />
					</div>
					<Skeleton className="h-10 w-36" />
				</div>
			);
			break;
		case "form":
			placeholder = (
				<div className="grid gap-5 rounded-lg border border-border bg-card p-5">
					<Skeleton className="h-6 w-40" />
					{rows.slice(0, 3).map((row) => (
						<div key={row} className="grid max-w-lg gap-2">
							<Skeleton className="h-3 w-24" />
							<Skeleton className="h-10 w-full" />
						</div>
					))}
				</div>
			);
			break;
		case "page":
			placeholder = (
				<div className="mx-auto grid min-h-svh max-w-6xl content-start gap-6 px-5 py-10 sm:px-10 sm:py-14">
					<Skeleton className="h-8 w-2/5 max-w-64" />
					<Skeleton className="h-4 w-3/5 max-w-72" />
					<div className="grid gap-5 rounded-lg border border-border bg-card p-6">
						<Skeleton className="h-6 w-40" />
						<SkeletonLines count={4} />
					</div>
				</div>
			);
			break;
	}
	return (
		<div role="status" className="min-w-0">
			<span className="sr-only">{message}</span>
			<div aria-hidden="true">{placeholder}</div>
		</div>
	);
}
