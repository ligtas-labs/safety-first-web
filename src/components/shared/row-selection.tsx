import { type ReactNode, useState } from "react";

export function useRowSelection(rows: { id: string }[]) {
	const ids = rows.map(({ id }) => id);
	const scope = JSON.stringify([...ids].sort());
	const [selection, setSelection] = useState({ scope, ids: new Set<string>() });
	if (selection.scope !== scope) {
		setSelection({ scope, ids: new Set() });
	}
	const selected =
		selection.scope === scope ? selection.ids : new Set<string>();

	function update(next: string[]) {
		setSelection({ scope, ids: new Set(next) });
	}

	return {
		count: selected.size,
		all: ids.length > 0 && selected.size === ids.length,
		has: (id: string) => selected.has(id),
		toggle: (id: string) =>
			update(
				selected.has(id)
					? [...selected].filter((value) => value !== id)
					: [...selected, id],
			),
		toggleAll: () => update(selected.size === ids.length ? [] : ids),
		clear: () => update([]),
	};
}

export function RowCheckbox({
	label,
	checked,
	mixed = false,
	onChange,
}: {
	label: string;
	checked: boolean;
	mixed?: boolean;
	onChange: () => void;
}) {
	return (
		<label className="row-checkbox">
			<input
				type="checkbox"
				aria-label={label}
				checked={checked}
				ref={(node) => {
					if (node) node.indeterminate = mixed;
				}}
				onChange={onChange}
			/>
		</label>
	);
}

export function SelectionSummary({
	selection,
	actions,
}: {
	selection: ReturnType<typeof useRowSelection>;
	actions?: ReactNode;
}) {
	return (
		<div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 text-sm">
			<RowCheckbox
				label="Select all people on this page"
				checked={selection.all}
				mixed={selection.count > 0 && !selection.all}
				onChange={selection.toggleAll}
			/>
			<span role="status">
				{selection.count ? `${selection.count} selected` : "Select All"}
			</span>
			{selection.count > 0 && actions}
			{selection.count > 0 && (
				<button
					type="button"
					className="min-h-11 underline"
					onClick={selection.clear}
				>
					Clear Selection
				</button>
			)}
		</div>
	);
}
