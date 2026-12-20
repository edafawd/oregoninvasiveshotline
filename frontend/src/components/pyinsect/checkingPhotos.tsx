interface CheckingPhotosProps {
	/** Number of the photo being checked, starting at 1. */
	photoNumber: number;
	/** How many photos there are. */
	total: number;
	/** Whether the AI is still downloading. */
	waitingForAi: boolean;
	/** Whether the check failed. */
	failed: boolean;
	/** Checks the photos again. */
	onRetry: () => void;
	/** Continues to the report without the AI. */
	onSkip: () => void;
}

/** Shown while the AI looks at the photos. */
export default function CheckingPhotos({
	photoNumber,
	total,
	waitingForAi,
	failed,
	onRetry,
	onSkip,
}: CheckingPhotosProps) {
	if (failed) {
		return (
			<div className="detect-step" role="alert">
				<h2 className="screen-title">The AI couldn't check your photos</h2>
				<p>
					Check your internet connection and try again, or continue and choose
					the species yourself.
				</p>
				<div className="button-row">
					<button type="button" className="glass-button" onClick={onSkip}>
						Continue without AI
					</button>
					<button
						type="button"
						className="glass-button glass-button-main"
						onClick={onRetry}
					>
						Try again
					</button>
				</div>
			</div>
		);
	}

	return (
		<div className="detect-step">
			<h2 className="screen-title">Your results</h2>
			<p className="checking" role="status">
				{waitingForAi
					? "Getting the AI ready… The first time can take a minute."
					: `Checking photo ${photoNumber} of ${total}…`}
			</p>
		</div>
	);
}
