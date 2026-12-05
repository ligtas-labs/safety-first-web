import { type ReactNode, useEffect, useId, useRef, useState } from "react";

type CharacterLimitProps = {
	maxLength: number;
	value?: string | number | readonly string[];
	defaultValue?: string | number | readonly string[];
	describedBy?: string;
	children: (describedBy: string) => ReactNode;
};

export function CharacterLimit({
	maxLength,
	value,
	defaultValue,
	describedBy,
	children,
}: CharacterLimitProps) {
	const id = useId();
	const wrapper = useRef<HTMLSpanElement>(null);
	const [length, setLength] = useState(() => String(defaultValue ?? "").length);
	const count = value === undefined ? length : String(value).length;
	const atLimit = count >= maxLength;

	useEffect(() => {
		const field = wrapper.current?.querySelector<
			HTMLInputElement | HTMLTextAreaElement
		>("input, textarea");
		const form = field?.form;
		if (!field || !form) return;
		const resetCount = () =>
			queueMicrotask(() => setLength(field.value.length));
		form.addEventListener("reset", resetCount);
		return () => form.removeEventListener("reset", resetCount);
	}, []);

	return (
		<span
			ref={wrapper}
			data-character-limit=""
			className="block min-w-0"
			onInput={(event) => {
				if (
					event.target instanceof HTMLInputElement ||
					event.target instanceof HTMLTextAreaElement
				) {
					setLength(event.target.value.length);
				}
			}}
		>
			{children([describedBy, id].filter(Boolean).join(" "))}
			<span
				id={id}
				aria-hidden="true"
				className={`mt-1 block text-right text-xs tabular-nums ${atLimit ? "font-semibold text-destructive" : "text-muted-foreground"}`}
			>
				{count}/{maxLength}
				{atLimit && " · Limit reached"}
			</span>
		</span>
	);
}
