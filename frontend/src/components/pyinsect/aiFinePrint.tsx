/**
 * Reminds people that the AI's answers can be wrong: big on the start screen, small on the steps.
 * @param big - Shows it large and bold, for the start screen.
 */
export default function AiFinePrint({ big = false }: { big?: boolean }) {
	return big ? (
		<p className="fs-4 fw-bold mt-4 mb-0 text-center text-danger">
			This AI may not be correct.
		</p>
	) : (
		<p
			className="mt-4 mb-0 text-center text-muted"
			style={{ fontSize: "0.75rem" }}
		>
			This AI may not be correct.
		</p>
	);
}
