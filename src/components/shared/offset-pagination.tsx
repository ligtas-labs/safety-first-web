import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui";
import { createOffsetPage, pageSizes } from "./offset-page";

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
					disabled={pending}
					value={limit}
					onChange={(event) =>
						onChange(createOffsetPage(Number(event.target.value)))
					}
				>
					{pageSizes.map((size) => (
						<option key={size} value={size}>
							{size}
						</option>
					))}
				</select>
			</label>
			<p role="status">
				{total ? offset + 1 : 0}–{offset + visible} of {total}
			</p>
			<div className="offset-pagination-controls">
				<Button
					variant="outline"
					size="icon"
					disabled={pending || offset === 0}
					aria-label="Previous page"
					onClick={() =>
						onChange(createOffsetPage(limit, Math.max(0, offset - limit)))
					}
				>
					<ChevronLeft size={16} aria-hidden="true" />
				</Button>
				<Button
					variant="outline"
					size="icon"
					disabled={pending || offset + limit >= total}
					aria-label="Next page"
					onClick={() => onChange(createOffsetPage(limit, offset + limit))}
				>
					<ChevronRight size={16} aria-hidden="true" />
				</Button>
			</div>
		</nav>
	);
}
