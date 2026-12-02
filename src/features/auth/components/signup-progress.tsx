const steps = [
	"Email and password",
	"Profile details",
	"Verify email",
] as const;

export function SignupProgress({ current }: { current: 1 | 2 | 3 }) {
	return (
		<ol className="auth-progress" aria-label="Account creation progress">
			{steps.map((step, index) => (
				<li
					key={step}
					aria-current={index + 1 === current ? "step" : undefined}
					data-complete={index + 1 < current || undefined}
				>
					<span className="auth-progress-number" aria-hidden="true">
						{index + 1}
					</span>
					<span>{step}</span>
				</li>
			))}
		</ol>
	);
}
