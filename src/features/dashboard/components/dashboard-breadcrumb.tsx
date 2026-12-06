import { ChevronRight } from "lucide-react";
import { Fragment, type MouseEventHandler } from "react";

type BreadcrumbLink = { label: string; href: string };
const overview = { label: "Overview", href: "/dashboard" };

export function DashboardBreadcrumb({
	current,
	parents = [overview],
	onNavigate,
}: {
	current: string;
	parents?: BreadcrumbLink[];
	onNavigate?: MouseEventHandler<HTMLAnchorElement>;
}) {
	return (
		<nav aria-label="Breadcrumb" className="dashboard-breadcrumb">
			<ol>
				{parents.map(({ href, label }) => (
					<Fragment key={href}>
						<li>
							<a href={href} onClick={onNavigate} title={label}>
								{label}
							</a>
						</li>
						<li className="shrink-0" aria-hidden="true">
							<ChevronRight size={14} />
						</li>
					</Fragment>
				))}
				<li aria-current="page" title={current}>
					{current}
				</li>
			</ol>
		</nav>
	);
}
