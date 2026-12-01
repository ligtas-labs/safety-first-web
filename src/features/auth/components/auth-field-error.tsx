export function AuthFieldError({ id, error }: { id: string; error?: string }) {
	return error ? (
		<span
			id={`${id}-error`}
			className="text-sm leading-snug text-red-800"
			role="alert"
		>
			{error}
		</span>
	) : null;
}
