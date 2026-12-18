import AiFinePrint from "./aiFinePrint";

interface LoadingScreenProps {
	/** How much of the AI has downloaded, 0 to 100. */
	percent: number;
	/** True once the AI is ready to use. */
	ready: boolean;
	/** A message to show if the AI failed to load. */
	error?: string;
	/** Called when the person taps Start. */
	onStart: () => void;
	/** Called when the person taps Try again after an error. */
	onRetry: () => void;
}

/** First Pyinsect screen: says what the app is for while the AI downloads. */
export default function LoadingScreen({
	percent,
	ready,
	error,
	onStart,
	onRetry,
}: LoadingScreenProps) {
	return (
		<div className="py-3 text-center" data-testid="pyinsect-loading">
			<div className="fs-1" aria-hidden="true">
				🐛
			</div>
			<h2 className="h5 mb-3">Pyinsect</h2>
			<p className="mb-4">
				This app was built for reporting invasive species, the EAB (emerald ash
				borer) specifically.
			</p>

			{error ? (
				<div role="alert" className="alert alert-danger">
					<p className="mb-2">{error}</p>
					<button
						type="button"
						className="btn btn-outline-danger"
						onClick={onRetry}
					>
						Try again
					</button>
				</div>
			) : ready ? (
				<button
					type="button"
					className="btn btn-primary px-4"
					data-testid="pyinsect-start"
					onClick={onStart}
				>
					Start
				</button>
			) : (
				<>
					<div
						className="progress mx-auto mb-2"
						role="progressbar"
						aria-label="Loading the AI"
						aria-valuenow={percent}
						aria-valuemin={0}
						aria-valuemax={100}
						style={{ height: "0.5rem", maxWidth: "20rem" }}
					>
						<div className="progress-bar" style={{ width: `${percent}%` }} />
					</div>
					<p className="small text-muted" role="status">
						Loading the AI… {percent}%
					</p>
				</>
			)}

			<AiFinePrint big />
		</div>
	);
}
