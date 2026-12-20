import type { ModelState } from "./types";

interface ModelStatusProps {
	/** Whether the AI can be used yet. */
	state: ModelState;
	/** Share of the download that is done, from 0 to 1. */
	progress: number;
	/** Starts the download again. */
	onRetry: () => void;
}

/** Small label that shows how far the AI's download is. */
export default function ModelStatus({
	state,
	progress,
	onRetry,
}: ModelStatusProps) {
	const percent = Math.round(progress * 100);

	return (
		<div className={`ai-status ai-status-${state}`} data-testid="ai-status">
			<span className="ai-status-dot" aria-hidden="true" />
			{state === "loading" && `Loading the AI… ${percent}%`}
			{state === "ready" && "AI ready"}
			{state === "failed" && (
				<>
					The AI couldn't load
					<button type="button" onClick={onRetry}>
						Try again
					</button>
				</>
			)}
		</div>
	);
}
