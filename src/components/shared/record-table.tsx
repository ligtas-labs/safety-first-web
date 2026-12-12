import "./record-table.css";
import { Menu } from "@base-ui/react/menu";
import {
	ArrowDown,
	ArrowUp,
	ArrowUpDown,
	EllipsisVertical,
	type LucideIcon,
} from "lucide-react";
import { type ComponentProps, useId } from "react";
import { Button } from "@/components/ui";

export function RecordTable({ className, ...props }: ComponentProps<"table">) {
	return (
		<div className="catalog-grid-scroll">
			<table
				{...props}
				className={["record-table", className].filter(Boolean).join(" ")}
			/>
		</div>
	);
}

export type CatalogSort = { key: string; direction: "asc" | "desc" };

export function nextSortDirection(
	current: CatalogSort | undefined,
	key: string,
) {
	return current?.key === key && current.direction === "asc" ? "desc" : "asc";
}

export function RecordHeader({
	label,
	icon: Icon,
	sort,
	active,
	onSort,
	className,
}: {
	label: string;
	icon: LucideIcon;
	sort?: string;
	active?: CatalogSort;
	onSort?: (key: string) => void;
	className?: string;
}) {
	const direction = sort && active?.key === sort ? active.direction : undefined;
	const Marker =
		direction === "asc"
			? ArrowUp
			: direction === "desc"
				? ArrowDown
				: ArrowUpDown;
	const title = (
		<>
			<Icon size={15} aria-hidden="true" className="shrink-0" /> {label}
		</>
	);
	return (
		<th
			scope="col"
			className={className}
			aria-sort={
				direction
					? direction === "asc"
						? "ascending"
						: "descending"
					: undefined
			}
		>
			{sort && onSort ? (
				<button
					type="button"
					className="catalog-sort"
					title={`Sort ${label} ${nextSortDirection(active, sort) === "asc" ? "ascending" : "descending"}`}
					onClick={() => onSort(sort)}
				>
					{title}
					<Marker
						size={13}
						aria-hidden="true"
						className="sort-indicator shrink-0"
					/>
				</button>
			) : (
				<span className="inline-flex items-center gap-2">{title}</span>
			)}
		</th>
	);
}

export function RecordActions({
	label,
	disabled,
	items,
}: {
	label: string;
	disabled: boolean;
	items: {
		label: string;
		action: () => void;
		destructive?: boolean;
		icon?: LucideIcon;
	}[];
}) {
	return (
		<Menu.Root modal={false}>
			<Menu.Trigger
				render={
					<Button variant="ghost" size="icon" className="record-menu-trigger" />
				}
				aria-label={`Actions for ${label}`}
				disabled={disabled}
			>
				<EllipsisVertical size={18} aria-hidden="true" />
			</Menu.Trigger>
			<Menu.Portal>
				<Menu.Positioner align="end" sideOffset={5} className="z-50">
					<Menu.Popup className="min-w-48 rounded-md border border-border bg-popover p-1 text-popover-foreground shadow-lg">
						{items.map(({ icon: Icon, ...item }) => (
							<Menu.Item
								key={item.label}
								onClick={item.action}
								className={`flex min-h-11 cursor-pointer items-center gap-2 rounded px-3 py-2 text-sm outline-none data-highlighted:bg-muted ${item.destructive ? "text-destructive" : ""}`}
							>
								{Icon && (
									<Icon size={16} aria-hidden="true" className="shrink-0" />
								)}
								{item.label}
							</Menu.Item>
						))}
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.Root>
	);
}

const date = new Intl.DateTimeFormat("en-PH", { dateStyle: "medium" });

export function RecordDate({ value }: { value: string }) {
	const parsed = new Date(value);
	return (
		<time className="whitespace-nowrap tabular-nums" dateTime={value}>
			{date.format(parsed)}
		</time>
	);
}

export function RecordSort({
	sort,
	options,
	onChange,
}: {
	sort: CatalogSort;
	options: { key: string; label: string }[];
	onChange: (key: string, direction: CatalogSort["direction"]) => void;
}) {
	const id = useId();
	return (
		<div className="catalog-toolbar-row">
			<label htmlFor={id}>Sort By</label>
			<div className="catalog-filter-controls">
				<select
					id={id}
					value={`${sort.key}:${sort.direction}`}
					onChange={(event) => {
						const [key, direction] = event.target.value.split(":");
						onChange(key, direction === "desc" ? "desc" : "asc");
					}}
				>
					{options.flatMap(({ key, label }) => [
						<option key={`${key}:asc`} value={`${key}:asc`}>
							{label} (Ascending)
						</option>,
						<option key={`${key}:desc`} value={`${key}:desc`}>
							{label} (Descending)
						</option>,
					])}
				</select>
			</div>
		</div>
	);
}
