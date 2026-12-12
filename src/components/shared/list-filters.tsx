import { Search, SlidersHorizontal } from "lucide-react";
import { type ReactNode, useId, useState } from "react";
import { Button, Input } from "@/components/ui";
import { useMobileCatalog } from "@/hooks/use-mobile-catalog";
import { fieldLength } from "@/lib/forms/field-lengths";

type SelectFilter = { name: string; label: string; values: readonly string[] };

export function FilterToggle({
	open,
	controls,
	active,
	onToggle,
}: {
	open: boolean;
	controls: string;
	active: boolean;
	onToggle: () => void;
}) {
	return (
		<Button
			type="button"
			variant="outline"
			className="relative"
			aria-label="Filters"
			aria-expanded={open}
			aria-controls={controls}
			aria-description={active ? "Filters applied" : undefined}
			onClick={onToggle}
		>
			<SlidersHorizontal size={16} aria-hidden="true" />
			<span className="hidden sm:inline">Filters</span>
			{active && (
				<span
					aria-hidden="true"
					className="absolute top-1 right-1 size-2 rounded-full bg-foreground"
				/>
			)}
		</Button>
	);
}

export function ListFilters({
	label,
	filters,
	options = [],
	onChange,
	action,
	mobileSort,
}: {
	label: string;
	filters: Record<string, string>;
	options?: SelectFilter[];
	onChange: (name: string, value: string) => void;
	action?: ReactNode;
	mobileSort?: ReactNode;
}) {
	const id = useId();
	const [search, setSearch] = useState(filters.search ?? "");
	const [open, setOpen] = useState(false);
	const mobile = useMobileCatalog();
	return (
		<div className="catalog-toolbar list-catalog-toolbar">
			<div className="catalog-toolbar-row">
				<label htmlFor={`${id}-search`}>Search</label>
				<form
					aria-label={label}
					onSubmit={(event) => {
						event.preventDefault();
						onChange("search", search.trim());
					}}
				>
					<Input
						id={`${id}-search`}
						type="search"
						aria-label={label}
						placeholder={mobile ? "Search" : label}
						value={search}
						maxLength={fieldLength.search}
						showCharacterCount={false}
						onChange={(event) => {
							setSearch(event.target.value);
							if (!event.target.value && filters.search) onChange("search", "");
						}}
					/>
					<Button
						type="submit"
						variant="outline"
						size="icon"
						aria-label="Search"
						title="Search"
					>
						<Search size={16} aria-hidden="true" />
					</Button>
				</form>
			</div>
			{mobile && options.length > 0 && (
				<FilterToggle
					open={open}
					controls={`${id}-filters`}
					active={options.some(({ name }) => Boolean(filters[name]))}
					onToggle={() => setOpen(!open)}
				/>
			)}
			{options.length > 0 && (
				<div
					className="catalog-filter-panel"
					id={`${id}-filters`}
					hidden={mobile && !open}
				>
					{options.map((option) => (
						<div className="catalog-toolbar-row" key={option.name}>
							<label htmlFor={`${id}-${option.name}`}>{option.label}</label>
							<div className="catalog-filter-controls">
								<select
									id={`${id}-${option.name}`}
									value={filters[option.name] ?? ""}
									onChange={(event) =>
										onChange(option.name, event.target.value)
									}
								>
									<option value="">All</option>
									{option.values.map((value) => (
										<option key={value} value={value}>
											{value.charAt(0).toUpperCase() + value.slice(1)}
										</option>
									))}
								</select>
							</div>
						</div>
					))}
					{mobile && mobileSort}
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
			{action && <div className="ml-auto shrink-0">{action}</div>}
		</div>
	);
}
