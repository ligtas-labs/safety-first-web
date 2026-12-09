import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui";

export function OffsetPagination({
	label = "Course pagination",
	offset,
	limit,
	total,
	visible,
	pending,
	onChange,
}: {
	label?: string;
	offset: number;
	limit: number;
	total: number;
	visible: number;
	pending: boolean;
	onChange: (page: { offset: number; limit: number }) => void;
}) {
	return (
		<nav className="offset-pagination" aria-label={label} aria-busy={pending}>
			<label>
				Rows per page
				<select
					value={limit}
					onChange={(event) =>
						onChange({ offset: 0, limit: Number(event.target.value) })
					}
				>
					<option value={10}>10</option>
					<option value={25}>25</option>
					<option value={50}>50</option>
				</select>
			</label>
			<p role="status">
				{offset + 1}–{offset + visible} of {total}
			</p>
			<div className="offset-pagination-controls">
				<Button
					variant="outline"
					size="icon"
					disabled={pending || offset === 0}
					aria-label="Previous page"
					onClick={() =>
						onChange({ offset: Math.max(0, offset - limit), limit })
					}
				>
					<ChevronLeft size={16} aria-hidden="true" />
				</Button>
				<Button
					variant="outline"
					size="icon"
					disabled={pending || offset + limit >= total}
					aria-label="Next page"
					onClick={() => onChange({ offset: offset + limit, limit })}
				>
					<ChevronRight size={16} aria-hidden="true" />
				</Button>
			</div>
		</nav>
	);
}
