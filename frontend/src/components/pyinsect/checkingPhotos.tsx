interface CheckingPhotosProps {
	/** Number of the photo being checked, starting at 1. */
	photoNumber: number;
	/** How many photos there are. */
	total: number;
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
	failed,
	onRetry,
	onSkip,
}: CheckingPhotosProps) {
	if (failed) {
		return (
			<div role="alert">
				<h2 className="h5">The AI couldn't check your photos</h2>
				<p>
					Check your internet connection and try again, or continue and choose
					the species yourself.
				</p>
				<div className="d-flex justify-content-end gap-2">
					<button
						type="button"
						className="btn btn-outline-secondary"
						onClick={onSkip}
					>
						Continue without AI
					</button>
					<button type="button" className="btn btn-primary" onClick={onRetry}>
						Try again
					</button>
				</div>
			</div>
		);
	}

	return (
		<div className="py-5 text-center" role="status">
			<div className="spinner-border mb-3 text-primary" aria-hidden="true" />
			<p className="mb-0">
				Checking photo {photoNumber} of {total}…
			</p>
		</div>
	);
}
