import { Search, SlidersHorizontal } from "lucide-react";
import { type ReactNode, useState } from "react";
import { Button, Input } from "@/components/ui";
import { useMobileCatalog } from "@/hooks/use-mobile-catalog";

type SelectFilter = { name: string; label: string; values: readonly string[] };

export function ListFilters({
	label,
	filters,
	options = [],
	onChange,
	action,
}: {
	label: string;
	filters: Record<string, string>;
	options?: SelectFilter[];
	onChange: (name: string, value: string) => void;
	action?: ReactNode;
}) {
	const [search, setSearch] = useState(filters.search ?? "");
	const [open, setOpen] = useState(false);
	const mobile = useMobileCatalog();
	return (
		<div className="mb-3 flex min-w-0 flex-wrap items-end gap-2 lg:flex-nowrap">
			<div className="flex min-w-0 flex-1 items-center gap-2 lg:max-w-sm">
				<form
					className="flex min-w-0 flex-1 items-center gap-2"
					aria-label={label}
					onSubmit={(event) => {
						event.preventDefault();
						onChange("search", search.trim());
					}}
				>
					<Input
						type="search"
						aria-label={label}
						placeholder={label}
						value={search}
						maxLength={160}
						showCharacterCount={false}
						onChange={(event) => setSearch(event.target.value)}
					/>
					<Button
						type="submit"
						variant="outline"
						size="icon"
						aria-label="Search"
						title="Search"
					>
						<Search aria-hidden="true" />
					</Button>
				</form>
				{mobile && options.length > 0 && (
					<Button
						type="button"
						variant="outline"
						aria-label="Filters"
						aria-expanded={open}
						onClick={() => setOpen(!open)}
					>
						<SlidersHorizontal aria-hidden="true" />
						<span className="hidden sm:inline">Filters</span>
					</Button>
				)}
			</div>
			{options.length > 0 && (!mobile || open) && (
				<div className="order-last flex w-full flex-wrap items-end gap-2 lg:order-none lg:w-auto lg:shrink-0 lg:flex-nowrap">
					{options.map((option) => (
						<label className="grid gap-1" key={option.name}>
							{option.label}
							<select
								className="h-8 min-w-24 rounded-md border border-border bg-background px-2 text-sm"
								value={filters[option.name] ?? ""}
								onChange={(event) => onChange(option.name, event.target.value)}
							>
								<option value="">All</option>
								{option.values.map((value) => (
									<option key={value} value={value}>
										{value.charAt(0).toUpperCase() + value.slice(1)}
									</option>
								))}
							</select>
						</label>
					))}
					{Object.values(filters).some(Boolean) && (
						<Button
							variant="ghost"
							onClick={() => {
								setSearch("");
								onChange("search", "");
								for (const option of options) onChange(option.name, "");
							}}
						>
							Clear filters
						</Button>
					)}
				</div>
			)}
			{action && (
				<div className="ml-auto flex shrink-0 items-center">{action}</div>
			)}
		</div>
	);
}
