interface ModelLoadingProps {
	/** Share of the download that is done, from 0 to 1. */
	progress: number;
	/** Whether the download failed. */
	failed: boolean;
	/** Starts the download again. */
	onRetry: () => void;
	/** Opens the first step without waiting for the AI. */
	onSkip: () => void;
}

/** First Pyinsect screen, shown while the AI downloads. */
export default function ModelLoading({
	progress,
	failed,
	onRetry,
	onSkip,
}: ModelLoadingProps) {
	const percent = Math.round(progress * 100);

	return (
		<div className="py-4 text-center">
			<h2 className="h5">
				{failed ? "The AI couldn't load" : "Loading the AI…"}
			</h2>
			<p className="text-muted">
				{failed
					? "Check your internet connection and try again. You can also add photos now and try again later."
					: "It checks your photos on your own device. The first time can take a minute."}
			</p>
			{!failed && (
				<div
					className="progress mb-3"
					role="progressbar"
					aria-label="AI download"
					aria-valuenow={percent}
					aria-valuemin={0}
					aria-valuemax={100}
				>
					<div className="progress-bar" style={{ width: `${percent}%` }}>
						{percent}%
					</div>
				</div>
			)}
			<div className="d-flex justify-content-center gap-2">
				{failed && (
					<button type="button" className="btn btn-primary" onClick={onRetry}>
						Try again
					</button>
				)}
				<button
					type="button"
					className="btn btn-outline-secondary"
					onClick={onSkip}
				>
					Continue without waiting
				</button>
			</div>
		</div>
	);
}
