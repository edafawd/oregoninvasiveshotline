/** Reminds the user that the AI can make mistakes. */
export default function AiWarning() {
	return (
		<div className="alert alert-warning d-flex gap-2 px-3 py-2" role="note">
			<i className="bi bi-exclamation-triangle-fill" aria-hidden="true" />
			<strong>AI might not always be correct</strong>
		</div>
	);
}
